<?php

/**
 * Unit tests for CssInjectionService.
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V.
 *
 * @spec openspec/specs/css-architecture/spec.md
 */

declare(strict_types=1);

namespace OCA\Thematiq\Tests\Unit\Service;

use OCA\Thematiq\Service\AppBrandService;
use OCA\Thematiq\Service\AppMenuService;
use OCA\Thematiq\Service\CssInjectionBrands;
use OCA\Thematiq\Service\CssInjectionChrome;
use OCA\Thematiq\Service\CssInjectionContext;
use OCA\Thematiq\Service\CssInjectionLayers;
use OCA\Thematiq\Service\CssInjectionService;
use OCA\Thematiq\Service\CssInjectionTokenFiles;
use OCA\Thematiq\Service\CustomCssService;
use OCA\Thematiq\Service\DesignSystemService;
use OCA\Thematiq\Service\FontService;
use OCA\Thematiq\Service\GroupThemingService;
use OCA\Thematiq\Service\HeaderUserService;
use OCA\Thematiq\Service\LayoutOptionsService;
use OCA\Thematiq\Service\LogoLayerService;
use OCA\Thematiq\Service\RuntimeFile\DirectoryRuntimeFileStore;
use OCA\Thematiq\Service\RuntimeFile\RuntimeFileLocator;
use OCA\Thematiq\Service\StockTokensService;
use OCA\Thematiq\Service\ThemePreviewBannerService;
use OCA\Thematiq\Tests\Unit\Support\FileList;
use OCP\App\IAppManager;
use OCP\IConfig;
use OCP\ITempManager;
use OCP\IURLGenerator;
use PHPUnit\Framework\Attributes\DataProvider;
use PHPUnit\Framework\MockObject\MockObject;
use PHPUnit\Framework\TestCase;
use Psr\Log\LoggerInterface;
use RuntimeException;

/**
 * Unit tests for CssInjectionService.
 *
 * `emitStyle()`/`emitStylesheetLink()` are the only two side-effecting calls in the
 * service (they delegate to `\OCP\Util::addStyle()`/`addHeader()`, which
 * requires a full Nextcloud bootstrap this suite does not have). They are
 * overridden via a partial mock so every test can assert the exact call
 * sequence without ever invoking the real static Nextcloud API.
 */
class CssInjectionServiceTest extends TestCase {

	/**
	 * The config mock.
	 *
	 * @var IConfig&MockObject
	 */
	private $config;

	/**
	 * The design system service mock.
	 *
	 * @var DesignSystemService&MockObject
	 */
	private $designSystemService;

	/**
	 * Gates and reads the freeform custom CSS layer.
	 *
	 * @var CustomCssService|\PHPUnit\Framework\MockObject\MockObject
	 */
	private $customCssService;

	/**
	 * The font service mock.
	 *
	 * @var FontService&MockObject
	 */
	private $fontService;

	/**
	 * The URL generator mock.
	 *
	 * @var IURLGenerator&MockObject
	 */
	private $urlGenerator;

	/**
	 * The per-group theming service mock (resolves the effective token set).
	 *
	 * @var GroupThemingService&MockObject
	 */
	private $groupThemingService;

	/**
	 * The theme preview banner service mock.
	 *
	 * The banner has its own dedicated coverage
	 * ({@see ThemePreviewBannerServiceTest}); these tests assert the
	 * stylesheet cascade only, so the mock is left inert.
	 *
	 * @var ThemePreviewBannerService&MockObject
	 */
	private $previewBannerService;

	/**
	 * The logger mock — asserts that a skipped layer is never silent.
	 *
	 * @var LoggerInterface&MockObject
	 */
	private $logger;

	/**
	 * The stock-token resolver mock.
	 *
	 * Inert by default — `getCss()` returns null, which is the "could not read
	 * the instance" answer and therefore the shipped-file behaviour every other
	 * test in this suite was written against.
	 *
	 * @var StockTokensService&MockObject
	 */
	private $stockTokens;

	/**
	 * A real locator over a temporary store; a test puts a runtime file in
	 * place with `$this->runtimeFiles->store()->write()`.
	 *
	 * @var RuntimeFileLocator
	 */
	private RuntimeFileLocator $runtimeFiles;

	/**
	 * The temporary directory the locator's store and app path use.
	 *
	 * @var string
	 */
	private string $runtimeDir;

	/**
	 * The brand-per-app mock; no app has a brand unless a test says so.
	 *
	 * @var AppBrandService&MockObject
	 */
	private $appBrands;

	/**
	 * Set up mocks before each test.
	 *
	 * @return void
	 */
	protected function setUp(): void {
		parent::setUp();
		$this->config = $this->createMock(type: IConfig::class);
		$this->designSystemService = $this->createMock(type: DesignSystemService::class);
		$this->customCssService = $this->createMock(type: CustomCssService::class);
		$this->fontService = $this->createMock(type: FontService::class);
		$this->urlGenerator = $this->createMock(type: IURLGenerator::class);
		$this->groupThemingService = $this->createMock(type: GroupThemingService::class);
		$this->previewBannerService = $this->createMock(type: ThemePreviewBannerService::class);
		$this->logger = $this->createMock(type: LoggerInterface::class);
		$this->stockTokens = $this->createMock(type: StockTokensService::class);
		$this->stockTokens->method('getCss')->willReturn(null);
		$this->appBrands = $this->createMock(type: AppBrandService::class);

		$this->runtimeDir = sys_get_temp_dir() . '/thematiq-injection-' . bin2hex(random_bytes(4));
		// The repository is the app directory, read-only, so shipped files
		// such as img/logos/rijkshuisstijl.svg resolve as they do in a release.
		$appManager = $this->createMock(type: IAppManager::class);
		$appManager->method('getAppPath')->willReturn(\dirname(__DIR__, 3));
		$this->urlGenerator->method('linkTo')->willReturnCallback(
			fn (string $appName, string $file) => '/custom_apps/' . $appName . '/' . $file
		);
		$routes = $this->createMock(type: IURLGenerator::class);
		$routes->method('linkToRoute')->willReturnCallback(static fn (string $route, array $args): string => 'runtime:' . $args['name']);
		$this->runtimeFiles = new RuntimeFileLocator(
			appManager: $appManager,
			store: new DirectoryRuntimeFileStore(root: $this->runtimeDir . '/store'),
			urlGenerator: $routes,
			tempManager: $this->createMock(type: ITempManager::class)
		);

		// Default: no group mapping configured, so the resolver returns the
		// plain appconfig token set — byte-identical to pre-per-group behaviour.
		$this->groupThemingService->method('resolveTokenSetForRequest')->willReturnCallback(
			fn () => $this->config->getAppValue('nldesign', 'token_set', 'nextcloud')
		);

		// No blanket `hasFonts()` default here: PHPUnit's InvocationMocker
		// resolves overlapping unconstrained stubs in REGISTRATION order (the
		// first-registered unconstrained stub wins for every call), so a
		// setUp()-level default would silently shadow a test's own
		// `willReturn(true)`. Each test configures `hasFonts()` explicitly
		// instead (an unconfigured bool-returning mock method defaults to
		// `false`, which is what every non-font test below relies on).
	}//end setUp()

	/**
	 * The position of the first entry that starts with a prefix, failing the test when there is none.
	 *
	 * @param array<int, string> $log The emitted entries, in order.
	 * @param string $prefix The start to look for.
	 *
	 * @return int The index.
	 */
	private function indexStartingWith(array $log, string $prefix): int {
		foreach ($log as $index => $entry) {
			if (str_starts_with($entry, $prefix) === true) {
				return $index;
			}
		}

		$this->fail(message: 'no entry starts with ' . $prefix . ' in ' . json_encode($log));
	}//end indexStartingWith()

	/**
	 * Whether a static app stylesheet was linked as a header.
	 *
	 * @param array<int, string> $linkLog The emitted link URLs.
	 * @param string $file The stylesheet path relative to `css/`, without extension.
	 *
	 * @return bool True when one link points at it.
	 */
	private function linksStylesheet(array $linkLog, string $file): bool {
		foreach ($linkLog as $url) {
			if (str_starts_with($url, '/custom_apps/thematiq/css/' . $file . '.css?v=') === true) {
				return true;
			}
		}

		return false;
	}//end linksStylesheet()

	/**
	 * Clean up after each test.
	 *
	 * @return void
	 */
	protected function tearDown(): void {
		$remove = function (string $path) use (&$remove): void {
			if (is_dir($path) === true) {
				foreach (FileList::entries(directory: $path) as $entry) {
					if ($entry !== '.' && $entry !== '..') {
						$remove($path . '/' . $entry);
					}
				}

				rmdir($path);
			} elseif (is_file($path) === true) {
				unlink($path);
			}
		};
		$remove($this->runtimeDir);
		parent::tearDown();
	}//end tearDown()

	/**
	 * Build the service under test as a partial mock that captures every
	 * `emitStyle()`/`emitStylesheetLink()` call (in order) instead of calling the
	 * real static Nextcloud API.
	 *
	 * @param array<int, string> $styleLog Populated with each `emitStyle()` file, in call order.
	 * @param array<int, string> $fontLog Populated with each `emitStylesheetLink()` url, in call order.
	 *
	 * @return CssInjectionService&MockObject The service under test.
	 */
	private function buildService(array &$styleLog, array &$fontLog): CssInjectionService {
		$service = $this->getMockBuilder(className: CssInjectionService::class)
			->setConstructorArgs(
				[
					new CssInjectionContext(config: $this->config, designSystemService: $this->designSystemService, urlGenerator: $this->urlGenerator, logger: $this->logger),
					new CssInjectionLayers(
						customCssService: $this->customCssService,
						fontService: $this->fontService,
						previewBannerService: $this->previewBannerService,
						brands: new CssInjectionBrands(groupThemingService: $this->groupThemingService, appBrands: $this->appBrands)
					),
					new CssInjectionTokenFiles(
						stockTokens: $this->stockTokens,
						runtimeFiles: $this->runtimeFiles,
						logoLayer: new LogoLayerService(config: $this->config, urlGenerator: $this->urlGenerator, logger: $this->logger, files: $this->runtimeFiles)
					),
				]
			)
			->onlyMethods(['emitStyle', 'emitStylesheetLink', 'emitInlineStyle'])
			->getMock();

		$service->method('emitStyle')->willReturnCallback(
			function (string $file) use (&$styleLog) {
				$styleLog[] = $file;
			}
		);
		$service->method('emitStylesheetLink')->willReturnCallback(
			function (string $url) use (&$fontLog) {
				$fontLog[] = $url;
			}
		);

		return $service;
	}//end buildService()

	/**
	 * Configure the config mock to resolve to a given appconfig value map,
	 * defaulting `themed_contexts` to absent (all contexts themed).
	 *
	 * @param array<string, string> $overrides Appconfig key => value overrides.
	 *
	 * @return void
	 */
	private function configureAppValues(array $overrides = []): void {
		$defaults = [
			'token_set' => 'nextcloud',
			'hide_slogan' => '0',
			'show_menu_labels' => '0',
			'themed_contexts' => '[]',
		];
		$values = array_merge($defaults, $overrides);

		$this->config->method('getAppValue')->willReturnCallback(
			function (string $app, string $key, string $default) use ($values) {
				return $values[$key] ?? $default;
			}
		);
	}//end configureAppValues()

	/**
	 * The standard nldesign order: design-system stylesheets (declared
	 * order), token set, icon/error contrast, custom-overrides — layers 1-8.
	 *
	 * @spec openspec/specs/nextcloud-variable-mapping/spec.md#scenario-css-files-load-in-correct-order
	 *
	 * @return void
	 * @spec openspec/specs/css-architecture/spec.md#scenario-standard-css-load-order-for-nldesign-design-system
	 * @spec openspec/specs/css-architecture/spec.md#scenario-token-set-css-loaded-after-design-system-stylesheets
	 * @spec openspec/specs/css-architecture/spec.md#scenario-order-on-a-workspace-page
	 */
	public function testStandardNldesignOrder(): void {
		$this->configureAppValues(overrides: ['token_set' => 'rijkshuisstijl']);
		$this->designSystemService->method('getTokenSetMeta')->with('rijkshuisstijl')
			->willReturn(['design_system' => 'nldesign']);
		$this->designSystemService->method('getDesignSystem')->with('nldesign')->willReturn(
			[
				'id' => 'nldesign',
				'name' => 'NL Design System',
				'description' => '',
				'stylesheets' => [
					'systems/nldesign/fonts',
					'systems/nldesign/defaults',
					'systems/nldesign/utrecht-bridge',
					'systems/nldesign/theme',
					'systems/nldesign/overrides',
					'systems/nldesign/element-overrides',
				],
			]
		);

		// Saved overrides live in the runtime store and are linked by route,
		// not emitted as a static app stylesheet.
		$this->runtimeFiles->store()->write('css/custom-overrides.css', ':root { --color-primary: #154273; }');

		$styleLog = [];
		$fontLog = [];
		$service = $this->buildService(styleLog: $styleLog, fontLog: $fontLog);
		$service->inject('user');

		$this->assertSame(
			expected: [
				'systems/nldesign/fonts',
				'systems/nldesign/defaults',
				'systems/nldesign/utrecht-bridge',
				'systems/nldesign/theme',
				'systems/nldesign/overrides',
				'systems/nldesign/element-overrides',
				'tokens/rijkshuisstijl',
				'token-overrides/rijkshuisstijl',
				'icon-contrast',
				'error-contrast',
				'rich-text-contrast',
				'theme-scopes',
				'component-scopes',
			],
			actual: $styleLog
		);
		$this->assertCount(expectedCount: 1, haystack: $fontLog);
		$this->assertStringStartsWith(prefix: 'runtime:css/custom-overrides.css?v=', string: $fontLog[0]);
	}//end testStandardNldesignOrder()

	/**
	 * The "none" design system (stock Nextcloud) loads no layer 1-7 stylesheet
	 * and no token/contrast CSS. It DOES load component-scopes, and then
	 * custom-overrides on top of it.
	 *
	 * The component layer is what makes a stock instance themable at all: every
	 * instance starts on the stock `nextcloud` set, so without it an admin had
	 * to pick some other theme before the token editor could change anything —
	 * you needed a theme in order to make one. It only redirects Nextcloud's own
	 * variables inside a component's subtree and every component token is
	 * undeclared until somebody sets one, so an untouched stock instance still
	 * renders byte-identically to stock.
	 *
	 * @return void
	 * @spec openspec/specs/css-architecture/spec.md#scenario-stock-nextcloud-design-system-loads-no-stylesheets
	 */
	public function testNoneDesignSystemLoadsOnlyTheComponentLayer(): void {
		$this->configureAppValues(overrides: ['token_set' => 'nextcloud']);
		$this->designSystemService->method('getTokenSetMeta')->willReturn(['design_system' => 'none']);
		$this->designSystemService->method('getDesignSystem')->with('none')->willReturn(
			[
				'id' => 'none',
				'name' => 'No design system',
				'description' => '',
				'stylesheets' => [],
			]
		);

		$styleLog = [];
		$fontLog = [];
		$service = $this->buildService(styleLog: $styleLog, fontLog: $fontLog);
		$service->inject('user');

		$this->assertSame(expected: ['theme-scopes', 'component-scopes'], actual: $styleLog);
		$this->assertSame(expected: [], actual: $fontLog);
	}//end testNoneDesignSystemLoadsOnlyTheComponentLayer()

	/**
	 * A custom set saved off stock Nextcloud is on `none` too, but unlike the
	 * stock set it HAS a file, and that file is where its values live. It is
	 * loaded before the component layer that reads it, and the set gets an
	 * overrides file of its own — neither the shared one nor the stock set's.
	 *
	 * @return void
	 */
	public function testACustomSetOnNoneLoadsItsOwnTokenFile(): void {
		$this->configureAppValues(overrides: ['token_set' => 'custom-openwoo']);
		$this->designSystemService->method('getTokenSetMeta')->willReturn(['design_system' => 'none']);
		$this->designSystemService->method('getDesignSystem')->with('none')->willReturn(
			[
				'id' => 'none',
				'name' => 'No design system',
				'description' => '',
				'stylesheets' => [],
			]
		);

		$styleLog = [];
		$fontLog = [];
		$service = $this->buildService(styleLog: $styleLog, fontLog: $fontLog);
		$service->inject('user');

		$this->assertSame(expected: ['tokens/custom-openwoo', 'theme-scopes', 'component-scopes'], actual: $styleLog);
	}//end testACustomSetOnNoneLoadsItsOwnTokenFile()

	/**
	 * A set that gives an internal token a value carries the internal scopes,
	 * inline and directly after the component scopes.
	 *
	 * @spec openspec/specs/css-architecture/spec.md
	 *
	 * @return void
	 * @spec openspec/specs/css-architecture/spec.md#scenario-order-on-a-workspace-page-internal-scopes-sit-after-the-component-scopes
	 */
	public function testASetWithAnInternalTokenCarriesTheInternalScopesAfterTheComponentScopes(): void {
		$this->configureAppValues(overrides: ['token_set' => 'custom-openwoo']);
		$this->designSystemService->method('getTokenSetMeta')->willReturn(['design_system' => 'none']);
		$this->designSystemService->method('getDesignSystem')->with('none')->willReturn(
			['id' => 'none', 'name' => 'No design system', 'description' => '', 'stylesheets' => []]
		);
		$this->runtimeFiles->store()->write('css/tokens/custom-openwoo.css', ":root {\n\t--nldesign-nc-dp-hover-color: #e8eef5;\n}\n");

		$styleLog = [];
		$fontLog = [];
		$manifest = $this->buildService(styleLog: $styleLog, fontLog: $fontLog)->getStylesheetManifest('custom-openwoo');

		$this->assertSame(
			expected: ['tokens', 'theme-scopes', 'component-scopes', 'internal-scopes'],
			actual: array_column($manifest['layers'], 'layer')
		);
		$last = end($manifest['layers']);
		$this->assertSame(expected: 'inline', actual: $last['kind']);
		$this->assertSame(expected: CssInjectionService::INTERNAL_SCOPES_STYLE_ID, actual: $last['id']);
		$this->assertStringContainsString(needle: '--dp-hover-color: var(--nldesign-nc-dp-hover-color);', haystack: (string)$last['css']);
	}//end testASetWithAnInternalTokenCarriesTheInternalScopesAfterTheComponentScopes()

	/**
	 * Saved overrides are the last stylesheet link the page gets, after every
	 * design-system and token layer.
	 *
	 * @spec openspec/specs/runtime-file-storage/spec.md
	 * @spec openspec/specs/custom-css-overrides/spec.md#scenario-file-exists-with-custom-tokens
	 * @spec openspec/specs/custom-css-overrides/spec.md#scenario-custom-override-wins-over-nl-design-token-set
	 * @spec openspec/specs/css-architecture/spec.md#scenario-custom-overrides-still-come-last
	 *
	 * @return void
	 * @spec openspec/specs/css-architecture/spec.md#scenario-custom-overrides-always-loaded-last
	 */
	public function testCustomOverridesAlwaysLoadedLast(): void {
		$this->configureAppValues();
		$this->designSystemService->method('getTokenSetMeta')->willReturn(['design_system' => 'nldesign']);
		$this->designSystemService->method('getDesignSystem')->willReturn(
			[
				'id' => 'nldesign',
				'name' => 'NL Design System',
				'description' => '',
				'stylesheets' => ['systems/nldesign/fonts'],
			]
		);
		$this->runtimeFiles->store()->write('css/custom-overrides-nextcloud.css', ':root {}');

		$styleLog = [];
		$fontLog = [];
		$service = $this->buildService(styleLog: $styleLog, fontLog: $fontLog);
		$service->inject('user');

		$this->assertNotContains(
			needle: 'custom-overrides-nextcloud',
			haystack: $styleLog,
			message: 'overrides are not a static app stylesheet any more'
		);
		$this->assertStringStartsWith(prefix: 'runtime:css/custom-overrides-nextcloud.css?v=', string: (string)end($fontLog));
	}//end testCustomOverridesAlwaysLoadedLast()

	/**
	 * hide-slogan and show-menu-labels load last, after custom-overrides,
	 * only when their respective appconfig flags are enabled.
	 *
	 * Nextcloud prints every addStyle() stylesheet before every header, and
	 * the saved overrides are a header, so the two toggles must be headers
	 * too: as addStyle() entries they landed BEFORE custom-overrides (#944).
	 *
	 * @spec openspec/specs/css-architecture/spec.md#scenario-conditional-css-loading
	 * @spec openspec/specs/menu-labels/spec.md#scenario-css-loading-order-relative-to-other-conditionals
	 *
	 * @return void
	 * @spec openspec/specs/platform-properties/spec.md#scenario-the-slogan-is-hidden
	 * @spec openspec/specs/hide-slogan/spec.md#scenario-feature-enabled-loads-css
	 * @spec openspec/specs/hide-slogan/spec.md#scenario-css-loading-position-in-cascade
	 */
	public function testConditionalStylesheetsLoadedWhenEnabled(): void {
		$this->configureAppValues(overrides: ['hide_slogan' => '1', 'show_menu_labels' => '1']);
		$this->runtimeFiles->store()->write('css/custom-overrides-nextcloud.css', ':root {}');
		$this->designSystemService->method('getTokenSetMeta')->willReturn(['design_system' => 'nldesign']);
		$this->designSystemService->method('getDesignSystem')->willReturn(
			[
				'id' => 'nldesign',
				'name' => 'NL Design System',
				'description' => '',
				'stylesheets' => [],
			]
		);

		$styleLog = [];
		$fontLog = [];
		$service = $this->buildService(styleLog: $styleLog, fontLog: $fontLog);
		$service->inject('user');

		$this->assertNotContains(needle: 'hide-slogan', haystack: $styleLog, message: 'an addStyle() entry is printed before every header');
		$this->assertNotContains(needle: 'show-menu-labels', haystack: $styleLog, message: 'an addStyle() entry is printed before every header');
		$overrides = $this->indexStartingWith(log: $fontLog, prefix: 'runtime:css/custom-overrides-nextcloud.css');
		$slogan = $this->indexStartingWith(log: $fontLog, prefix: '/custom_apps/thematiq/css/hide-slogan.css?v=');
		$labels = $this->indexStartingWith(log: $fontLog, prefix: '/custom_apps/thematiq/css/show-menu-labels.css?v=');
		$this->assertGreaterThanOrEqual(minimum: 0, actual: $overrides, message: 'the saved overrides are linked');
		$this->assertGreaterThan(minimum: $overrides, actual: $slogan, message: 'hide-slogan loads after custom-overrides');
		$this->assertGreaterThan(minimum: $slogan, actual: $labels, message: 'show-menu-labels loads after hide-slogan');
	}//end testConditionalStylesheetsLoadedWhenEnabled()

	/**
	 * The slogan stylesheet is linked whichever token set is active.
	 *
	 * One set per run, so each case gets a fresh config mock.
	 *
	 * @spec openspec/specs/hide-slogan/spec.md#scenario-feature-works-with-all-token-sets
	 *
	 * @param string $tokenSet The active token set.
	 *
	 * @return void
	 */
	#[DataProvider('sloganTokenSetProvider')]
	public function testHideSloganLoadsForEveryTokenSet(string $tokenSet): void {
		$this->configureAppValues(overrides: ['hide_slogan' => '1', 'token_set' => $tokenSet]);
		$this->designSystemService->method('getTokenSetMeta')->willReturn(['design_system' => 'nldesign']);
		$this->designSystemService->method('getDesignSystem')->willReturn(
			['id' => 'nldesign', 'name' => 'NL Design System', 'description' => '', 'stylesheets' => []]
		);

		$styleLog = [];
		$fontLog = [];
		$service = $this->buildService(styleLog: $styleLog, fontLog: $fontLog);
		$service->inject('user');

		$this->assertTrue(
			condition: $this->linksStylesheet(linkLog: $fontLog, file: 'hide-slogan'),
			message: "hide-slogan must load with the {$tokenSet} token set"
		);
	}//end testHideSloganLoadsForEveryTokenSet()

	/**
	 * Token sets the slogan test runs against.
	 *
	 * @return array<string, array{string}> One row per set.
	 */
	public static function sloganTokenSetProvider(): array {
		return [
			'stock nextcloud' => ['nextcloud'],
			'rijkshuisstijl' => ['rijkshuisstijl'],
			'a municipality' => ['amsterdam'],
		];
	}//end sloganTokenSetProvider()

	/**
	 * The conditional stylesheets are absent when their flags are disabled.
	 *
	 * @return void
	 * @spec openspec/specs/component-tokens/spec.md#scenario-off-by-default-leaves-stored-component-colours-alone
	 * @spec openspec/specs/component-tokens/spec.md#scenario-on-does-not-destroy-what-it-overrules
	 * @spec openspec/specs/hide-slogan/spec.md#scenario-feature-disabled-skips-css
	 * @spec openspec/specs/hide-slogan/spec.md#scenario-slogan-visible-when-feature-disabled
	 */
	public function testConditionalStylesheetsAbsentWhenDisabled(): void {
		$this->configureAppValues();
		$this->designSystemService->method('getTokenSetMeta')->willReturn(['design_system' => 'nldesign']);
		$this->designSystemService->method('getDesignSystem')->willReturn(
			[
				'id' => 'nldesign',
				'name' => 'NL Design System',
				'description' => '',
				'stylesheets' => [],
			]
		);

		$styleLog = [];
		$fontLog = [];
		$service = $this->buildService(styleLog: $styleLog, fontLog: $fontLog);
		$service->inject('user');

		$this->assertNotContains(needle: 'hide-slogan', haystack: $styleLog);
		$this->assertNotContains(needle: 'show-menu-labels', haystack: $styleLog);
		$this->assertFalse(condition: $this->linksStylesheet(linkLog: $fontLog, file: 'hide-slogan'));
		$this->assertFalse(condition: $this->linksStylesheet(linkLog: $fontLog, file: 'show-menu-labels'));
		$this->assertNotContains(needle: 'primary-lock', haystack: $styleLog);
	}//end testConditionalStylesheetsAbsentWhenDisabled()

	/**
	 * With hide_slogan and show_menu_labels never written to IConfig, both
	 * stylesheets stay off: the injector's own default is '0'.
	 *
	 * @spec openspec/specs/hide-slogan/spec.md#scenario-default-value-when-not-configured
	 * @spec openspec/specs/menu-labels/spec.md#scenario-default-value-when-not-configured
	 *
	 * @return void
	 */
	public function testTogglesAbsentFromConfigDefaultToOff(): void {
		// Only the keys a fresh instance has; every other read gets the caller's default.
		$this->config->method('getAppValue')->willReturnCallback(
			function (string $app, string $key, string $default) {
				return ['token_set' => 'nextcloud', 'themed_contexts' => '[]'][$key] ?? $default;
			}
		);
		$this->designSystemService->method('getTokenSetMeta')->willReturn(['design_system' => 'nldesign']);
		$this->designSystemService->method('getDesignSystem')->willReturn(
			[
				'id' => 'nldesign',
				'name' => 'NL Design System',
				'description' => '',
				'stylesheets' => [],
			]
		);

		$styleLog = [];
		$fontLog = [];
		$service = $this->buildService(styleLog: $styleLog, fontLog: $fontLog);
		$service->inject('user');

		$this->assertNotContains(needle: 'hide-slogan', haystack: $styleLog);
		$this->assertNotContains(needle: 'show-menu-labels', haystack: $styleLog);
		$this->assertFalse(condition: $this->linksStylesheet(linkLog: $fontLog, file: 'hide-slogan'));
		$this->assertFalse(condition: $this->linksStylesheet(linkLog: $fontLog, file: 'show-menu-labels'));
	}//end testTogglesAbsentFromConfigDefaultToOff()

	/**
	 * Only the exact string '1' turns a toggle on. Loose truthy values that a
	 * `== true` or `(bool)` reading would accept leave the stylesheet out.
	 *
	 * @param string $stored The raw IConfig value.
	 *
	 * @spec openspec/specs/hide-slogan/spec.md#scenario-boot-phase-reads-and-compares-correctly
	 *
	 * @return void
	 */
	#[DataProvider('looseTruthyProvider')]
	public function testConditionalStylesheetsIgnoreLooseTruthyValues(string $stored): void {
		$this->configureAppValues(overrides: ['hide_slogan' => $stored, 'show_menu_labels' => $stored]);
		$this->designSystemService->method('getTokenSetMeta')->willReturn(['design_system' => 'nldesign']);
		$this->designSystemService->method('getDesignSystem')->willReturn(
			[
				'id' => 'nldesign',
				'name' => 'NL Design System',
				'description' => '',
				'stylesheets' => [],
			]
		);

		$styleLog = [];
		$fontLog = [];
		$service = $this->buildService(styleLog: $styleLog, fontLog: $fontLog);
		$service->inject('user');

		$this->assertNotContains(needle: 'hide-slogan', haystack: $styleLog);
		$this->assertNotContains(needle: 'show-menu-labels', haystack: $styleLog);
		$this->assertFalse(condition: $this->linksStylesheet(linkLog: $fontLog, file: 'hide-slogan'));
		$this->assertFalse(condition: $this->linksStylesheet(linkLog: $fontLog, file: 'show-menu-labels'));
	}//end testConditionalStylesheetsIgnoreLooseTruthyValues()

	/**
	 * Values a loose comparison would read as "on".
	 *
	 * @return array<string, array{0: string}>
	 */
	public static function looseTruthyProvider(): array {
		return [
			'yes' => ['yes'],
			'true' => ['true'],
			'on' => ['on'],
			'01' => ['01'],
			'1 with a space' => [' 1'],
		];
	}//end looseTruthyProvider()

	/**
	 * `primary-lock` is emitted only while the setting is on, and LAST of all.
	 *
	 * It and `custom-overrides.css` both write `--nldesign-component-*` at
	 * `:root` with `!important`, so the later of the two wins. While the
	 * setting is on the brand primary is meant to beat a per-component value
	 * the admin stored earlier, which is only true if this layer comes after
	 * the overrides — hence the position is asserted, not just the presence.
	 *
	 * @spec openspec/specs/component-tokens/spec.md
	 *
	 * @return void
	 * @spec openspec/specs/component-tokens/spec.md#scenario-switching-it-on-makes-the-primary-win
	 * @spec openspec/specs/component-tokens/spec.md#scenario-on-overrules-a-stored-per-component-value
	 */
	public function testPrimaryLockEmittedLastWhenTheSettingIsOn(): void {
		$this->configureAppValues(overrides: ['primary_drives_components' => '1']);
		$this->runtimeFiles->store()->write('css/custom-overrides-nextcloud.css', ':root {}');
		$this->designSystemService->method('getTokenSetMeta')->willReturn(['design_system' => 'nldesign']);
		$this->designSystemService->method('getDesignSystem')->willReturn(
			[
				'id' => 'nldesign',
				'name' => 'NL Design System',
				'description' => '',
				'stylesheets' => [],
			]
		);

		$styleLog = [];
		$fontLog = [];
		$service = $this->buildService(styleLog: $styleLog, fontLog: $fontLog);
		$service->inject('user');

		// Nextcloud prints every addStyle() stylesheet before every header,
		// and the saved overrides are a header, so the lock must be one too.
		$this->assertNotContains(needle: 'primary-lock', haystack: $styleLog);
		$this->assertStringContainsString(
			needle: 'css/primary-lock.css',
			haystack: (string)end($fontLog),
			message: 'primary-lock is the last link emitted'
		);
		$this->assertGreaterThan(
			minimum: $this->indexStartingWith(log: $fontLog, prefix: 'runtime:css/custom-overrides-nextcloud.css'),
			actual: $this->indexStartingWith(log: $fontLog, prefix: '/custom_apps/thematiq/css/primary-lock.css'),
			message: 'primary-lock must come after custom-overrides, or the stored value would win'
		);
	}//end testPrimaryLockEmittedLastWhenTheSettingIsOn()

	/**
	 * Custom fonts inject a `<link>` header (not a static stylesheet) after
	 * the token-set styles, only when at least one font is configured, and
	 * never for the "none" design system.
	 *
	 * @return void
	 */
	public function testCustomFontsInjectedWhenConfigured(): void {
		$this->configureAppValues();
		$this->designSystemService->method('getTokenSetMeta')->willReturn(['design_system' => 'nldesign']);
		$this->designSystemService->method('getDesignSystem')->willReturn(
			[
				'id' => 'nldesign',
				'name' => 'NL Design System',
				'description' => '',
				'stylesheets' => [],
			]
		);
		$this->fontService->method('hasFonts')->willReturn(true);
		$this->fontService->method('getRevision')->willReturn(3);
		$this->urlGenerator->method('linkToRoute')->with('thematiq.font.css')
			->willReturn('https://example.test/apps/thematiq/fonts/css');

		$styleLog = [];
		$fontLog = [];
		$service = $this->buildService(styleLog: $styleLog, fontLog: $fontLog);
		$service->inject('user');

		$this->assertSame(expected: ['https://example.test/apps/thematiq/fonts/css?v=3'], actual: $fontLog);
	}//end testCustomFontsInjectedWhenConfigured()

	/**
	 * No font link is emitted for the "none" design system, even with fonts configured.
	 *
	 * @return void
	 */
	public function testCustomFontsNotInjectedForNoneDesignSystem(): void {
		$this->configureAppValues();
		$this->designSystemService->method('getTokenSetMeta')->willReturn(['design_system' => 'none']);
		$this->designSystemService->method('getDesignSystem')->willReturn(
			[
				'id' => 'none',
				'name' => 'No design system',
				'description' => '',
				'stylesheets' => [],
			]
		);
		$this->fontService->method('hasFonts')->willReturn(true);

		$styleLog = [];
		$fontLog = [];
		$service = $this->buildService(styleLog: $styleLog, fontLog: $fontLog);
		$service->inject('user');

		$this->assertSame(expected: [], actual: $fontLog);
	}//end testCustomFontsNotInjectedForNoneDesignSystem()

	/**
	 * When the active design system is `lasuite` AND `marianne_enabled` is
	 * `'1'`, `systems/lasuite/marianne` is emitted immediately after the
	 * declared lasuite stylesheets (which already include the base
	 * `systems/lasuite/fonts` layer).
	 *
	 * @spec openspec/specs/marianne-font/spec.md
	 *
	 * @return void
	 */
	public function testMarianneEmittedWhenLasuiteAndGateEnabled(): void {
		$this->configureAppValues(overrides: ['token_set' => 'lasuite', 'marianne_enabled' => '1']);
		$this->designSystemService->method('getTokenSetMeta')->with('lasuite')
			->willReturn(['design_system' => 'lasuite']);
		$this->designSystemService->method('getDesignSystem')->with('lasuite')->willReturn(
			[
				'id' => 'lasuite',
				'name' => 'La Suite numérique',
				'description' => '',
				'stylesheets' => [
					'systems/lasuite/fonts',
					'systems/lasuite/defaults',
					'systems/lasuite/brand-override',
					'systems/lasuite/bridge',
					'systems/lasuite/element-overrides',
				],
			]
		);

		$styleLog = [];
		$fontLog = [];
		$service = $this->buildService(styleLog: $styleLog, fontLog: $fontLog);
		$service->inject('user');

		$this->assertSame(
			expected: [
				'systems/lasuite/fonts',
				'systems/lasuite/defaults',
				'systems/lasuite/brand-override',
				'systems/lasuite/bridge',
				'systems/lasuite/element-overrides',
				'systems/lasuite/marianne',
				'tokens/lasuite',
				'icon-contrast',
				'error-contrast',
				'rich-text-contrast',
				'theme-scopes',
				'component-scopes',
			],
			actual: $styleLog
		);

		$fontsIndex = array_search('systems/lasuite/fonts', $styleLog, true);
		$marianneIndex = array_search('systems/lasuite/marianne', $styleLog, true);
		$this->assertGreaterThan(minimum: $fontsIndex, actual: $marianneIndex, message: 'marianne.css must load after the base fonts layer.');
	}//end testMarianneEmittedWhenLasuiteAndGateEnabled()

	/**
	 * On the login page the theme scopes follow the last stylesheet of the
	 * lasuite design system and come before the component scopes.
	 *
	 * @spec openspec/specs/css-architecture/spec.md
	 *
	 * @return void
	 * @spec openspec/specs/css-architecture/spec.md#scenario-order-on-the-login-page
	 */
	public function testThemeScopesFollowTheLastLasuiteStylesheetOnTheLoginPage(): void {
		$this->configureAppValues(overrides: ['token_set' => 'lasuite', 'marianne_enabled' => '0']);
		$this->designSystemService->method('getTokenSetMeta')->with('lasuite')
			->willReturn(['design_system' => 'lasuite']);
		$this->designSystemService->method('getDesignSystem')->with('lasuite')->willReturn(
			[
				'id' => 'lasuite',
				'name' => 'La Suite numérique',
				'description' => '',
				'stylesheets' => [
					'systems/lasuite/fonts',
					'systems/lasuite/defaults',
					'systems/lasuite/brand-override',
					'systems/lasuite/bridge',
					'systems/lasuite/element-overrides',
				],
			]
		);

		$styleLog = [];
		$fontLog = [];
		$service = $this->buildService(styleLog: $styleLog, fontLog: $fontLog);
		$service->inject('login');

		$lastSystem = array_search(needle: 'systems/lasuite/element-overrides', haystack: $styleLog, strict: true);
		$themeScopes = array_search(needle: 'theme-scopes', haystack: $styleLog, strict: true);
		$componentScopes = array_search(needle: 'component-scopes', haystack: $styleLog, strict: true);
		$this->assertNotFalse(condition: $lastSystem);
		$this->assertNotFalse(condition: $themeScopes);
		$this->assertNotFalse(condition: $componentScopes);
		$this->assertGreaterThan(minimum: $lastSystem, actual: $themeScopes);
		$this->assertGreaterThan(minimum: $themeScopes, actual: $componentScopes);
	}//end testThemeScopesFollowTheLastLasuiteStylesheetOnTheLoginPage()

	/**
	 * `systems/lasuite/marianne` is NOT emitted when the gate is off (the
	 * default), even for the `lasuite` design system.
	 *
	 * @spec openspec/specs/marianne-font/spec.md
	 * @spec openspec/specs/lasuite-stack/spec.md#scenario-inter-served-by-default-marianne-gated
	 *
	 * @return void
	 */
	public function testMarianneNotEmittedWhenGateDisabled(): void {
		$this->configureAppValues(overrides: ['token_set' => 'lasuite', 'marianne_enabled' => '0']);
		$this->designSystemService->method('getTokenSetMeta')->willReturn(['design_system' => 'lasuite']);
		$this->designSystemService->method('getDesignSystem')->willReturn(
			[
				'id' => 'lasuite',
				'name' => 'La Suite numérique',
				'description' => '',
				'stylesheets' => ['systems/lasuite/fonts'],
			]
		);

		$styleLog = [];
		$fontLog = [];
		$service = $this->buildService(styleLog: $styleLog, fontLog: $fontLog);
		$service->inject('user');

		$this->assertNotContains(needle: 'systems/lasuite/marianne', haystack: $styleLog);
	}//end testMarianneNotEmittedWhenGateDisabled()

	/**
	 * `systems/lasuite/marianne` is NOT emitted for a non-lasuite design
	 * system, even when `marianne_enabled` is `'1'` (a stray flag from a
	 * previous lasuite session must not leak into another design system).
	 *
	 * @spec openspec/specs/marianne-font/spec.md
	 *
	 * @return void
	 */
	public function testMarianneNotEmittedForNonLasuiteDesignSystem(): void {
		$this->configureAppValues(overrides: ['token_set' => 'rijkshuisstijl', 'marianne_enabled' => '1']);
		$this->designSystemService->method('getTokenSetMeta')->willReturn(['design_system' => 'nldesign']);
		$this->designSystemService->method('getDesignSystem')->willReturn(
			[
				'id' => 'nldesign',
				'name' => 'NL Design System',
				'description' => '',
				'stylesheets' => ['systems/nldesign/fonts'],
			]
		);

		$styleLog = [];
		$fontLog = [];
		$service = $this->buildService(styleLog: $styleLog, fontLog: $fontLog);
		$service->inject('user');

		$this->assertNotContains(needle: 'systems/lasuite/marianne', haystack: $styleLog);
	}//end testMarianneNotEmittedForNonLasuiteDesignSystem()

	/**
	 * Absent `themed_contexts` themes every context (byte-identical default).
	 *
	 * @return void
	 * @spec openspec/specs/css-architecture/spec.md#scenario-default-themes-every-context
	 */
	public function testAbsentThemedContextsThemesEveryContext(): void {
		$this->configureAppValues(overrides: ['themed_contexts' => '[]']);
		$this->designSystemService->method('getTokenSetMeta')->willReturn(['design_system' => 'nldesign']);
		$this->designSystemService->method('getDesignSystem')->willReturn(
			[
				'id' => 'nldesign',
				'name' => 'NL Design System',
				'description' => '',
				'stylesheets' => [],
			]
		);

		foreach (['user', 'login', 'guest', 'public', 'error'] as $context) {
			$styleLog = [];
			$fontLog = [];
			$service = $this->buildService(styleLog: $styleLog, fontLog: $fontLog);
			$service->inject($context);

			$this->assertContains(needle: 'component-scopes', haystack: $styleLog, message: 'context ' . $context . ' must be themed');
		}
	}//end testAbsentThemedContextsThemesEveryContext()

	/**
	 * `["user"]` excludes every other configured context — `login` injects
	 * nothing, `user` remains fully themed.
	 *
	 * @return void
	 * @spec openspec/specs/css-architecture/spec.md#scenario-a-context-can-be-deliberately-unthemed
	 */
	public function testConfiguredListExcludesUnlistedContexts(): void {
		$this->configureAppValues(overrides: ['themed_contexts' => '["user"]']);
		$this->designSystemService->method('getTokenSetMeta')->willReturn(['design_system' => 'nldesign']);
		$this->designSystemService->method('getDesignSystem')->willReturn(
			[
				'id' => 'nldesign',
				'name' => 'NL Design System',
				'description' => '',
				'stylesheets' => [],
			]
		);

		$loginStyleLog = [];
		$loginFontLog = [];
		$loginService = $this->buildService(styleLog: $loginStyleLog, fontLog: $loginFontLog);
		$loginService->inject('login');
		$this->assertSame(expected: [], actual: $loginStyleLog);

		$userStyleLog = [];
		$userFontLog = [];
		$userService = $this->buildService(styleLog: $userStyleLog, fontLog: $userFontLog);
		$userService->inject('user');
		$this->assertContains(needle: 'component-scopes', haystack: $userStyleLog);
	}//end testConfiguredListExcludesUnlistedContexts()

	/**
	 * Unparseable JSON in `themed_contexts` fails open to themed, without raising.
	 *
	 * @return void
	 * @spec openspec/specs/css-architecture/spec.md#scenario-invalid-configuration-fails-open-to-themed
	 */
	public function testInvalidJsonThemedContextsFailsOpen(): void {
		$this->configureAppValues(overrides: ['themed_contexts' => 'not-json{']);
		$this->designSystemService->method('getTokenSetMeta')->willReturn(['design_system' => 'nldesign']);
		$this->designSystemService->method('getDesignSystem')->willReturn(
			[
				'id' => 'nldesign',
				'name' => 'NL Design System',
				'description' => '',
				'stylesheets' => [],
			]
		);

		$styleLog = [];
		$fontLog = [];
		$service = $this->buildService(styleLog: $styleLog, fontLog: $fontLog);
		$service->inject('public');

		$this->assertContains(needle: 'component-scopes', haystack: $styleLog);
	}//end testInvalidJsonThemedContextsFailsOpen()

	/**
	 * A non-array JSON value in `themed_contexts` also fails open to themed.
	 *
	 * @return void
	 */
	public function testNonArrayJsonThemedContextsFailsOpen(): void {
		$this->configureAppValues(overrides: ['themed_contexts' => '"not-an-array"']);
		$this->designSystemService->method('getTokenSetMeta')->willReturn(['design_system' => 'nldesign']);
		$this->designSystemService->method('getDesignSystem')->willReturn(
			[
				'id' => 'nldesign',
				'name' => 'NL Design System',
				'description' => '',
				'stylesheets' => [],
			]
		);

		$styleLog = [];
		$fontLog = [];
		$service = $this->buildService(styleLog: $styleLog, fontLog: $fontLog);
		$service->inject('guest');

		$this->assertContains(needle: 'component-scopes', haystack: $styleLog);
	}//end testNonArrayJsonThemedContextsFailsOpen()

	/**
	 * An unrecognized context value (a future/unmapped `renderAs`) is always
	 * themed, even when a configured list would otherwise exclude "user".
	 *
	 * @return void
	 */
	public function testUnknownContextAlwaysThemed(): void {
		$this->configureAppValues(overrides: ['themed_contexts' => '["login"]']);
		$this->designSystemService->method('getTokenSetMeta')->willReturn(['design_system' => 'nldesign']);
		$this->designSystemService->method('getDesignSystem')->willReturn(
			[
				'id' => 'nldesign',
				'name' => 'NL Design System',
				'description' => '',
				'stylesheets' => [],
			]
		);

		$styleLog = [];
		$fontLog = [];
		$service = $this->buildService(styleLog: $styleLog, fontLog: $fontLog);
		$service->inject('blank');

		$this->assertContains(needle: 'component-scopes', haystack: $styleLog);
	}//end testUnknownContextAlwaysThemed()

	/**
	 * The freeform layer is emitted AFTER custom-overrides so administrator
	 * intent wins the cascade.
	 *
	 * @spec openspec/specs/custom-css-freeform/spec.md
	 *
	 * @return void
	 * @spec openspec/specs/custom-css-freeform/spec.md#scenario-freeform-css-wins-over-the-token-editor
	 */
	public function testCustomCssEmittedLastWhenEnabledAndPresent(): void {
		$this->configureAppValues();
		$this->designSystemService->method('getTokenSetMeta')->willReturn([]);
		$this->designSystemService->method('getDesignSystem')->willReturn(['stylesheets' => []]);
		$this->customCssService->method('isEnabled')->willReturn(true);
		$this->customCssService->method('hasContent')->willReturn(true);
		$this->runtimeFiles->store()->write('css/custom-overrides-nextcloud.css', ':root {}');

		$styleLog = [];
		$fontLog = [];
		$service = $this->buildService(styleLog: $styleLog, fontLog: $fontLog);
		$service->inject('user');

		$this->assertGreaterThan(
			minimum: $this->indexStartingWith(log: $fontLog, prefix: 'runtime:css/custom-overrides-nextcloud.css'),
			actual: $this->indexStartingWith(log: $fontLog, prefix: 'runtime:css/custom-css.css'),
			message: 'custom-css must be emitted AFTER custom-overrides so it wins the cascade.'
		);
	}//end testCustomCssEmittedLastWhenEnabledAndPresent()

	/**
	 * With a theme preview active, the freeform stylesheet is linked before the
	 * preview banner injects its own assets, so a freeform rule never gets the
	 * last word over the banner's markup.
	 *
	 * @spec openspec/specs/custom-css-freeform/spec.md
	 *
	 * @return void
	 * @spec openspec/specs/custom-css-freeform/spec.md#scenario-freeform-css-does-not-affect-the-preview-banner
	 */
	public function testCustomCssIsLinkedBeforeThePreviewBannerAssets(): void {
		$this->configureAppValues();
		$this->designSystemService->method('getTokenSetMeta')->willReturn([]);
		$this->designSystemService->method('getDesignSystem')->willReturn(['stylesheets' => []]);
		$this->customCssService->method('isEnabled')->willReturn(true);
		$this->customCssService->method('hasContent')->willReturn(true);

		$styleLog = [];
		$fontLog = [];
		$this->previewBannerService->expects($this->once())->method('inject')->willReturnCallback(
			function () use (&$fontLog): void {
				$fontLog[] = 'preview-banner-assets';
			}
		);
		$service = $this->buildService(styleLog: $styleLog, fontLog: $fontLog);
		$service->inject('user');

		$this->assertLessThan(
			maximum: $this->indexStartingWith(log: $fontLog, prefix: 'preview-banner-assets'),
			actual: $this->indexStartingWith(log: $fontLog, prefix: 'runtime:css/custom-css.css'),
			message: 'custom-css must be linked before the preview banner injects its assets.'
		);
	}//end testCustomCssIsLinkedBeforeThePreviewBannerAssets()

	/**
	 * An instance that never opted in loads nothing, even if a file exists.
	 *
	 * @spec openspec/specs/custom-css-freeform/spec.md
	 *
	 * @return void
	 * @spec openspec/specs/custom-css-freeform/spec.md#scenario-feature-disabled-by-default-on-fresh-install
	 */
	public function testCustomCssNotEmittedWhenDisabled(): void {
		$this->configureAppValues();
		$this->designSystemService->method('getTokenSetMeta')->willReturn([]);
		$this->designSystemService->method('getDesignSystem')->willReturn(['stylesheets' => []]);
		$this->customCssService->method('isEnabled')->willReturn(false);
		$this->customCssService->method('hasContent')->willReturn(true);

		$styleLog = [];
		$fontLog = [];
		$service = $this->buildService(styleLog: $styleLog, fontLog: $fontLog);
		$service->inject('user');

		$this->assertNotContains(needle: 'custom-css', haystack: $styleLog);
	}//end testCustomCssNotEmittedWhenDisabled()

	/**
	 * Enabled but empty must not emit a pointless <link>.
	 *
	 * @spec openspec/specs/custom-css-freeform/spec.md
	 *
	 * @return void
	 */
	public function testCustomCssNotEmittedWhenEmpty(): void {
		$this->configureAppValues();
		$this->designSystemService->method('getTokenSetMeta')->willReturn([]);
		$this->designSystemService->method('getDesignSystem')->willReturn(['stylesheets' => []]);
		$this->customCssService->method('isEnabled')->willReturn(true);
		$this->customCssService->method('hasContent')->willReturn(false);

		$styleLog = [];
		$fontLog = [];
		$service = $this->buildService(styleLog: $styleLog, fontLog: $fontLog);
		$service->inject('user');

		$this->assertNotContains(needle: 'custom-css', haystack: $styleLog);
		$this->assertSame(
			expected: [],
			actual: array_values(array_filter($fontLog, fn (string $entry): bool => str_contains($entry, 'custom-css.css'))),
			message: 'Enabled but empty must not link the freeform layer.'
		);
		$this->assertFalse(
			condition: $this->runtimeFiles->store()->exists(name: CustomCssService::FILE),
			message: 'Rendering must not write the freeform file.'
		);
	}//end testCustomCssNotEmittedWhenEmpty()

	/**
	 * Configure the mocks so every layer after the overrides layer has
	 * something observable to emit: a custom font (layer 4.5), both
	 * conditional stylesheets (layer 5) and the preview banner (layer 6).
	 *
	 * Without this the "later layers still ran" assertions below would be
	 * vacuous — an empty style log is what a cancelled cascade produces too.
	 *
	 * @return void
	 */
	private function configureAllLaterLayers(): void {
		$this->configureAppValues(
			overrides: [
				'hide_slogan' => '1',
				'show_menu_labels' => '1',
			]
		);
		$this->designSystemService->method('getTokenSetMeta')->willReturn(['design_system' => 'nldesign']);
		$this->designSystemService->method('getDesignSystem')->willReturn(
			['stylesheets' => ['systems/nldesign/fonts']]
		);
		$this->fontService->method('hasFonts')->willReturn(true);
		$this->urlGenerator->method('linkToRoute')->willReturn('/index.php/apps/thematiq/fonts.css');
	}//end configureAllLaterLayers()

	/**
	 * Rendering a page writes nothing. With no saved overrides there is no
	 * file to link, none is created, and every later layer still runs.
	 *
	 * The injector used to create an empty overrides file inside the app
	 * directory on every render, which put a code integrity warning on every
	 * instance and failed outright on a read-only app directory.
	 *
	 * @spec openspec/specs/runtime-file-storage/spec.md
	 *
	 * @return void
	 */
	public function testRenderingWritesNothingAndLaterLayersStillRun(): void {
		$this->configureAllLaterLayers();

		$bannerInjected = false;
		$this->previewBannerService->method('inject')->willReturnCallback(
			function () use (&$bannerInjected) {
				$bannerInjected = true;
			}
		);

		$styleLog = [];
		$fontLog = [];
		$service = $this->buildService(styleLog: $styleLog, fontLog: $fontLog);
		$service->inject('user');

		$this->assertFalse(
			condition: $this->runtimeFiles->store()->exists('css/custom-overrides-nextcloud.css'),
			message: 'rendering created an overrides file'
		);
		$this->assertSame(expected: [], actual: $this->runtimeFiles->store()->listDirectory('css'), message: 'rendering stored a file');
		$this->assertContains(needle: 'systems/nldesign/fonts', haystack: $styleLog);
		$this->assertCount(
			expectedCount: 3,
			haystack: $fontLog,
			message: 'the fonts link and the two toggles: nothing was saved, so no overrides link'
		);
		$this->assertStringContainsString(needle: '/index.php/apps/thematiq/fonts.css', haystack: $fontLog[0]);
		$this->assertTrue(condition: $this->linksStylesheet(linkLog: $fontLog, file: 'hide-slogan'), message: 'layer 5 was cancelled');
		$this->assertTrue(condition: $this->linksStylesheet(linkLog: $fontLog, file: 'show-menu-labels'), message: 'layer 5 was cancelled');
		$this->assertTrue(condition: $bannerInjected, message: 'layer 6 (preview banner) was cancelled');
	}//end testRenderingWritesNothingAndLaterLayersStillRun()

	/**
	 * No saved overrides is the normal state of a fresh instance, not a
	 * failure: nothing is logged for it.
	 *
	 * @spec openspec/specs/runtime-file-storage/spec.md
	 *
	 * @return void
	 */
	public function testNoSavedOverridesIsNotAWarning(): void {
		$this->configureAllLaterLayers();

		$warnings = [];
		$this->logger->method('warning')->willReturnCallback(
			function (string $message) use (&$warnings) {
				$warnings[] = $message;
			}
		);

		$styleLog = [];
		$fontLog = [];
		$service = $this->buildService(styleLog: $styleLog, fontLog: $fontLog);
		$service->inject('user');

		$this->assertSame(expected: [], actual: $warnings);
	}//end testNoSavedOverridesIsNotAWarning()

	/**
	 * The isolation is general, not a special case for the overrides layer:
	 * a failure in an EARLY layer must not cancel the later ones either.
	 *
	 * @spec openspec/specs/css-architecture/spec.md#scenario-standard-css-load-order-for-nldesign-design-system
	 *
	 * @return void
	 */
	public function testAFailingDesignSystemLayerDoesNotCancelTheLaterLayers(): void {
		$this->configureAppValues(overrides: ['hide_slogan' => '1']);
		$this->runtimeFiles->store()->write('css/custom-overrides-nextcloud.css', ':root {}');
		$this->designSystemService->method('getTokenSetMeta')->willReturn(['design_system' => 'nldesign']);
		$this->designSystemService->method('getDesignSystem')->willThrowException(
			new RuntimeException('design-systems.json is unreadable')
		);

		$bannerInjected = false;
		$this->previewBannerService->method('inject')->willReturnCallback(
			function () use (&$bannerInjected) {
				$bannerInjected = true;
			}
		);

		$styleLog = [];
		$fontLog = [];
		$service = $this->buildService(styleLog: $styleLog, fontLog: $fontLog);
		$service->inject('user');

		$this->assertStringStartsWith(
			prefix: 'runtime:css/custom-overrides-nextcloud.css',
			string: (string)($fontLog[0] ?? ''),
			message: 'layer 4 was cancelled'
		);
		$this->assertTrue(condition: $this->linksStylesheet(linkLog: $fontLog, file: 'hide-slogan'), message: 'layer 5 was cancelled');
		$this->assertTrue(condition: $bannerInjected, message: 'layer 6 (preview banner) was cancelled');
	}//end testAFailingDesignSystemLayerDoesNotCancelTheLaterLayers()

	/**
	 * A failure in the LAST layer must not escape `inject()` either — it used
	 * to reach the listener's catch-all, which is what made the whole class
	 * of failures invisible.
	 *
	 * @spec openspec/specs/theme-preview/spec.md
	 *
	 * @return void
	 */
	public function testAFailingPreviewBannerIsContainedAndLogged(): void {
		$this->configureAllLaterLayers();
		$this->previewBannerService->method('inject')->willThrowException(
			new RuntimeException('initial state unavailable')
		);

		$warnings = [];
		$this->logger->method('warning')->willReturnCallback(
			function (string $message) use (&$warnings) {
				$warnings[] = $message;
			}
		);

		$styleLog = [];
		$fontLog = [];
		$service = $this->buildService(styleLog: $styleLog, fontLog: $fontLog);
		$service->inject('user');

		$this->assertContains(needle: 'component-scopes', haystack: $styleLog);
		$this->assertCount(expectedCount: 1, haystack: $warnings);
		$this->assertStringContainsString(needle: 'preview-banner', haystack: $warnings[0]);
	}//end testAFailingPreviewBannerIsContainedAndLogged()

	/**
	 * The prerequisite block is NOT a layer: if the active token set cannot be
	 * resolved there is nothing for any layer to be a function of, so the
	 * render is left unthemed — but it is logged, and it still does not throw.
	 *
	 * @spec openspec/specs/css-architecture/spec.md#scenario-standard-css-load-order-for-nldesign-design-system
	 *
	 * @return void
	 */
	public function testAnUnresolvableTokenSetLeavesThePageUnthemedAndLogged(): void {
		$this->configureAppValues();
		$this->designSystemService->method('getTokenSetMeta')->willThrowException(
			new RuntimeException('token set manifest unreadable')
		);

		$warnings = [];
		$this->logger->method('warning')->willReturnCallback(
			function (string $message) use (&$warnings) {
				$warnings[] = $message;
			}
		);

		$styleLog = [];
		$fontLog = [];
		$service = $this->buildService(styleLog: $styleLog, fontLog: $fontLog);
		$service->inject('user');

		$this->assertSame(expected: [], actual: $styleLog);
		$this->assertCount(expectedCount: 1, haystack: $warnings);
		$this->assertStringContainsString(needle: 'could not resolve the active token set', haystack: $warnings[0]);
	}//end testAnUnresolvableTokenSetLeavesThePageUnthemedAndLogged()

	/**
	 * Emit the design system + token set for one set, and return the log.
	 *
	 * @param string $tokenSet The selected set.
	 *
	 * @return array<int, string> The emitted stylesheets, in order.
	 */
	private function emitFor(string $tokenSet): array {
		$this->configureAppValues(overrides: ['token_set' => $tokenSet]);
		$this->designSystemService->method('getTokenSetMeta')->with($tokenSet)
			->willReturn(['design_system' => 'nldesign']);
		$this->designSystemService->method('getDesignSystem')->with('nldesign')->willReturn(
			[
				'id' => 'nldesign',
				'name' => 'NL Design System',
				'description' => '',
				'stylesheets' => ['systems/nldesign/element-overrides'],
			]
		);

		$styleLog = [];
		$fontLog = [];
		$this->buildService(styleLog: $styleLog, fontLog: $fontLog)->inject('user');

		return $styleLog;
	}//end emitFor()

	/**
	 * A token set that ships element overrides gets them AFTER its tokens.
	 *
	 * 🔴 Order is the whole point. The override exists to beat the design
	 * system's shared `element-overrides.css`, and it can only do that by being
	 * emitted later. `frankendesk` is the one set that ships such a file today:
	 * lasuite's shared rule masks the header logo to a single colour, which
	 * would destroy a deliberately two-tone mark.
	 *
	 * @return void
	 *
	 * @spec openspec/specs/app-token-set-selection/spec.md
	 */
	public function testASetWithElementOverridesGetsThemAfterItsTokens(): void {
		$emitted = $this->emitFor(tokenSet: 'frankendesk');

		$this->assertContains(needle: 'token-overrides/frankendesk', haystack: $emitted);
		$this->assertGreaterThan(
			minimum: array_search('systems/nldesign/element-overrides', $emitted, true),
			actual: array_search('token-overrides/frankendesk', $emitted, true),
			message: 'the set override must come AFTER the shared element overrides, or it cannot win'
		);
		$this->assertGreaterThan(
			minimum: array_search('tokens/frankendesk', $emitted, true),
			actual: array_search('token-overrides/frankendesk', $emitted, true),
			message: 'and after its own tokens, whose values it reads'
		);
	}//end testASetWithElementOverridesGetsThemAfterItsTokens()

	/**
	 * The manifest layers of a set that has a generated dark variant, with the given app values.
	 *
	 * @param array<string, string> $values App values on top of the frankendesk token set.
	 *
	 * @return array<int, array<string, mixed>> The layers.
	 */
	private function layersWithADarkVariant(array $values): array {
		$this->configureAppValues(overrides: ['token_set' => 'frankendesk'] + $values);
		$this->designSystemService->method('getTokenSetMeta')->with('frankendesk')
			->willReturn(['design_system' => 'lasuite']);
		$this->designSystemService->method('getDesignSystem')->with('lasuite')->willReturn(
			[
				'id' => 'lasuite',
				'name' => 'La Suite',
				'description' => '',
				'stylesheets' => ['systems/lasuite/element-overrides'],
			]
		);
		$this->designSystemService->method('hasGeneratedDarkVariant')->willReturn(true);
		$appManager = $this->createMock(type: IAppManager::class);
		$appManager->method('getAppPath')->willReturn(\dirname(__DIR__, 3));
		$links = $this->createMock(type: IURLGenerator::class);
		$links->method('linkTo')->willReturnCallback(static fn (string $appName, string $file): string => '/custom_apps/' . $appName . '/' . $file);
		$this->runtimeFiles = new RuntimeFileLocator(
			appManager: $appManager,
			store: new DirectoryRuntimeFileStore(root: $this->runtimeDir . '/store'),
			urlGenerator: $links,
			tempManager: $this->createMock(type: ITempManager::class)
		);

		$styleLog = [];
		$fontLog = [];

		return $this->buildService(styleLog: $styleLog, fontLog: $fontLog)->getStylesheetManifest('frankendesk')['layers'];
	}//end layersWithADarkVariant()

	/**
	 * The index of the first layer whose href contains the given text, or null.
	 *
	 * @param array<int, array<string, mixed>> $layers The layers.
	 * @param string                           $needle The text in the href.
	 *
	 * @return int|null The index.
	 */
	private function layerIndexOf(array $layers, string $needle): ?int {
		foreach ($layers as $index => $layer) {
			if ($layer['kind'] !== 'inline' && str_contains((string)($layer['href'] ?? ''), $needle) === true) {
				return $index;
			}
		}

		return null;
	}//end layerIndexOf()

	/**
	 * With dark variants on (the default), the dark file follows the set's token file and its token overrides,
	 * and comes before the contrast layers.
	 *
	 * @spec openspec/specs/dark-mode/spec.md#scenario-dark-stylesheet-loads-in-order
	 *
	 * @return void
	 */
	public function testTheDarkVariantLoadsAfterTheTokenFileAndItsOverrides(): void {
		$layers = $this->layersWithADarkVariant(values: []);

		$token = $this->layerIndexOf(layers: $layers, needle: '/css/tokens/frankendesk.css');
		$overrides = $this->layerIndexOf(layers: $layers, needle: '/css/token-overrides/frankendesk.css');
		$dark = $this->layerIndexOf(layers: $layers, needle: '/css/tokens/dark/frankendesk.css');
		$contrast = $this->layerIndexOf(layers: $layers, needle: '/css/icon-contrast.css');

		$this->assertNotNull(actual: $token, message: 'the token file is in the manifest');
		$this->assertNotNull(actual: $dark, message: 'the dark variant is in the manifest');
		$this->assertGreaterThan(minimum: $token, actual: $dark);
		$this->assertGreaterThan(minimum: $overrides, actual: $dark, message: 'the dark variant follows the token overrides');
		$this->assertLessThan(maximum: $contrast, actual: $dark, message: 'the dark variant comes before the contrast layers');
		$this->assertSame(expected: 'dark-variant', actual: $layers[$dark]['layer']);
	}//end testTheDarkVariantLoadsAfterTheTokenFileAndItsOverrides()

	/**
	 * Switching dark variants off stops the dark file loading, and leaves the files on disk alone.
	 *
	 * @spec openspec/specs/dark-mode/spec.md#scenario-toggle-disables-dark-variants
	 *
	 * @return void
	 */
	public function testTurningDarkVariantsOffLoadsNoDarkFile(): void {
		$layers = $this->layersWithADarkVariant(values: ['dark_variants' => '0']);

		$this->assertNull(actual: $this->layerIndexOf(layers: $layers, needle: '/css/tokens/dark/'));
		$this->assertNotNull(actual: $this->layerIndexOf(layers: $layers, needle: '/css/tokens/frankendesk.css'), message: 'the token file still loads');
		$this->assertFileExists(filename: dirname(__DIR__, 3) . '/css/tokens/dark/frankendesk.css');
	}//end testTurningDarkVariantsOffLoadsNoDarkFile()

	/**
	 * A set with a dark logo carries it AFTER its generated dark variant
	 * (thematiq#1021).
	 *
	 * The dark file declares the dark logo as a relative url, which resolves
	 * against the stylesheet that uses it and so breaks from
	 * css/token-overrides/. The inline dark layer restates it as an absolute
	 * url, and it can only win by coming later at the same specificity. It is
	 * part of the manifest, so applying the set without a reload carries it.
	 *
	 * @return void
	 *
	 * @spec openspec/specs/frankendesk-token-set/spec.md
	 * @spec openspec/specs/dark-mode/spec.md#scenario-a-user-in-dark-mode-sees-the-epe-logo-in-light-ink
	 */
	public function testADarkLogoLayerFollowsTheDarkVariant(): void {
		$this->configureAppValues(overrides: ['token_set' => 'frankendesk']);
		$this->designSystemService->method('getTokenSetMeta')->with('frankendesk')
			->willReturn(['design_system' => 'lasuite']);
		$this->designSystemService->method('getDesignSystem')->with('lasuite')->willReturn(
			[
				'id' => 'lasuite',
				'name' => 'La Suite',
				'description' => '',
				'stylesheets' => ['systems/lasuite/element-overrides'],
			]
		);
		$this->designSystemService->method('hasGeneratedDarkVariant')->willReturn(true);
		// The shared locator's url generator answers routes only; this one also
		// links shipped files, so the layer has a url to declare.
		$appManager = $this->createMock(type: IAppManager::class);
		$appManager->method('getAppPath')->willReturn(\dirname(__DIR__, 3));
		$links = $this->createMock(type: IURLGenerator::class);
		$links->method('linkTo')->willReturnCallback(static fn (string $appName, string $file): string => '/custom_apps/' . $appName . '/' . $file);
		$this->runtimeFiles = new RuntimeFileLocator(
			appManager: $appManager,
			store: new DirectoryRuntimeFileStore(root: $this->runtimeDir . '/store'),
			urlGenerator: $links,
			tempManager: $this->createMock(type: ITempManager::class)
		);

		$styleLog = [];
		$fontLog = [];
		$layers = $this->buildService(styleLog: $styleLog, fontLog: $fontLog)->getStylesheetManifest('frankendesk')['layers'];

		$darkFile = null;
		$darkLogo = null;
		foreach ($layers as $index => $layer) {
			if ($layer['kind'] !== 'inline' && str_contains((string)($layer['href'] ?? ''), '/css/tokens/dark/frankendesk.css') === true) {
				$darkFile = $index;
			}

			if ($layer['kind'] === 'inline' && $layer['id'] === CssInjectionService::DARK_LOGO_STYLE_ID) {
				$darkLogo = $index;
			}
		}

		$this->assertNotNull(actual: $darkFile, message: 'the dark variant is in the manifest');
		$this->assertNotNull(actual: $darkLogo, message: 'the dark logo layer is in the manifest');
		$this->assertGreaterThan(
			minimum: $darkFile,
			actual: $darkLogo,
			message: 'the dark logo layer must come after the dark variant, or its relative url wins'
		);
		$this->assertStringContainsString(needle: 'url(/custom_apps/thematiq/img/logos/frankendesk-dark.svg)', haystack: $layers[$darkLogo]['css']);
	}//end testADarkLogoLayerFollowsTheDarkVariant()

	/**
	 * A set without an overrides file loads nothing extra.
	 *
	 * The control: without this, the test above would pass on an
	 * implementation that emitted a `token-overrides/` stylesheet for EVERY
	 * set — including the ~45 that have no such file, each one a 404.
	 *
	 * @return void
	 *
	 * @spec openspec/specs/app-token-set-selection/spec.md
	 * @spec openspec/specs/frankendesk-token-set/spec.md#scenario-other-sets-keep-their-menu-la-frankendesk-apps-menu-follows-the-appmenu-board
	 * @spec openspec/specs/frankendesk-token-set/spec.md#scenario-other-sets-keep-their-brand-bar
	 * @spec openspec/specs/frankendesk-token-set/spec.md#scenario-other-sets-keep-their-widget-titles
	 * @spec openspec/specs/frankendesk-token-set/spec.md#scenario-other-sets-keep-their-tables
	 * @spec openspec/specs/frankendesk-token-set/spec.md#scenario-other-sets-keep-their-title-widget
	 * @spec openspec/specs/frankendesk-token-set/spec.md#scenario-other-sets-keep-their-launchpad-layout
	 * @spec openspec/specs/frankendesk-token-set/spec.md#scenario-other-sets-keep-their-bar-top-bar-ends-as-board-header-draws-it
	 */
	public function testASetWithoutElementOverridesLoadsNothingExtra(): void {
		// Amsterdam ships no css/token-overrides/ file (Rijkshuisstijl does since it carries the lint).
		$emitted = $this->emitFor(tokenSet: 'amsterdam');

		$this->assertContains(needle: 'tokens/amsterdam', haystack: $emitted);
		$this->assertNotContains(needle: 'token-overrides/amsterdam', haystack: $emitted);
		// Another set's board rules never reach this set's pages.
		$this->assertNotContains(needle: 'token-overrides/frankendesk', haystack: $emitted);
		$this->assertNotContains(needle: 'token-overrides/kvk', haystack: $emitted);
	}//end testASetWithoutElementOverridesLoadsNothingExtra()
	/**
	 * The stylesheet manifest is the SAME list `inject()` emits for the
	 * set-dependent layers — one owner for the cascade. Every file the page
	 * render adds for a set appears in the manifest, in the same order, as a
	 * URL under the app's `css/`; the set-independent layers (custom overrides,
	 * freeform CSS, the toggles) are not in it.
	 *
	 * @return void
	 *
	 * @spec openspec/specs/css-architecture/spec.md
	 */
	public function testStylesheetManifestMatchesInjectedSetLayers(): void {
		// The theming cachebuster joins the version, as it does on the app's scripts.
		$this->configureAppValues(overrides: ['token_set' => 'rijkshuisstijl', 'installed_version' => '9.9.9', 'cachebuster' => '42']);
		$this->designSystemService->method('getTokenSetMeta')->with('rijkshuisstijl')
			->willReturn(['design_system' => 'nldesign']);
		$this->designSystemService->method('getDesignSystem')->with('nldesign')->willReturn(
			[
				'id' => 'nldesign',
				'name' => 'NL Design System',
				'description' => '',
				'stylesheets' => [
					'systems/nldesign/fonts',
					'systems/nldesign/defaults',
					'systems/nldesign/utrecht-bridge',
					'systems/nldesign/theme',
					'systems/nldesign/overrides',
					'systems/nldesign/element-overrides',
				],
			]
		);
		$this->urlGenerator->method('linkTo')->willReturnCallback(
			fn (string $appName, string $file) => '/custom_apps/' . $appName . '/' . $file
		);

		$styleLog = [];
		$fontLog = [];
		$service = $this->buildService(styleLog: $styleLog, fontLog: $fontLog);
		$service->inject('user');
		$manifest = $service->getStylesheetManifest('rijkshuisstijl');

		$setIndependent = ['custom-overrides', 'custom-css', 'hide-slogan', 'show-menu-labels'];
		$injectedSetFiles = array_values(
			array_filter($styleLog, fn (string $file) => in_array($file, $setIndependent, true) === false)
		);

		$manifestFiles = [];
		foreach ($manifest['layers'] as $layer) {
			if ($layer['kind'] === 'file') {
				$this->assertStringEndsWith(
					suffix: '?v=9.9.9-42',
					string: $layer['href'],
					message: 'a manifest href carries the installed version and the theming cachebuster'
				);
				$manifestFiles[] = preg_replace('#^/custom_apps/thematiq/css/(.*)\.css\?v=.*$#', '$1', $layer['href']);
			} else {
				$this->assertSame(expected: 'inline', actual: $layer['kind']);
				$this->assertSame(
					expected: CssInjectionService::LOGO_STYLE_ID,
					actual: $layer['id'],
					message: 'the inline logo layer carries the id the client replaces it by'
				);
				$this->assertStringContainsString(needle: '--nldesign-logo-url', haystack: $layer['css']);
			}
		}

		$this->assertSame(expected: $injectedSetFiles, actual: $manifestFiles, message: 'manifest files equal the injected set layers, in order');
		$this->assertSame(expected: 'rijkshuisstijl', actual: $manifest['tokenSet']);
		$this->assertSame(expected: 'nldesign', actual: $manifest['designSystem']);
		$this->assertNotContains(needle: 'custom-overrides', haystack: $manifestFiles);
	}//end testStylesheetManifestMatchesInjectedSetLayers()

	/**
	 * Stock Nextcloud (design system `none`) whose instance theme could not be
	 * read carries exactly one set layer: the component scopes. The shipped
	 * snapshot is not a fallback for it (see the resolved case below).
	 *
	 * The manifest is what the client swaps when an admin changes set without a
	 * reload, so the layer has to be IN it — otherwise switching to stock would
	 * strip the component layer off the live page and the token editor would go
	 * inert until the next reload, which is the same trap as not emitting it at
	 * all. Everything else Thematiq adds is still removed.
	 *
	 * @return void
	 *
	 * @spec openspec/specs/css-architecture/spec.md
	 */
	public function testStylesheetManifestCarriesOnlyComponentScopesForStockNextcloud(): void {
		$this->configureAppValues();
		$this->designSystemService->method('getTokenSetMeta')->with('nextcloud')
			->willReturn(['design_system' => 'none']);
		$this->designSystemService->method('getDesignSystem')->with('none')->willReturn(
			[
				'id' => 'none',
				'name' => 'Nextcloud',
				'description' => '',
				'stylesheets' => [],
			]
		);

		$styleLog = [];
		$fontLog = [];
		$service = $this->buildService(styleLog: $styleLog, fontLog: $fontLog);
		$manifest = $service->getStylesheetManifest('nextcloud');

		$this->assertSame(expected: 'none', actual: $manifest['designSystem']);
		$this->assertSame(
			expected: ['theme-scopes', 'component-scopes'],
			actual: array_column($manifest['layers'], 'layer')
		);
	}//end testStylesheetManifestCarriesOnlyComponentScopesForStockNextcloud()

	/**
	 * Point the stock set at the `none` design system and make the instance
	 * answer with a resolved block, the way a running Nextcloud does.
	 *
	 * The mock is rebuilt rather than re-stubbed: setUp() already stubs
	 * `getCss()` to null, and PHPUnit lets the first unconstrained stub win.
	 *
	 * @param string $css The block the instance resolves to.
	 *
	 * @return void
	 */
	private function configureResolvedStockSet(string $css): void {
		$this->configureAppValues(overrides: ['token_set' => 'nextcloud']);
		$this->designSystemService->method('getTokenSetMeta')->with('nextcloud')
			->willReturn(['design_system' => 'none']);
		$this->designSystemService->method('getDesignSystem')->with('none')->willReturn(
			[
				'id' => 'none',
				'name' => 'Nextcloud',
				'description' => '',
				'stylesheets' => [],
			]
		);

		$this->stockTokens = $this->createMock(type: StockTokensService::class);
		$this->stockTokens->expects($this->atLeastOnce())->method('getCss')->willReturn($css);
	}//end configureResolvedStockSet()

	/**
	 * The stock set carries the tokens the instance itself resolves, as the
	 * inline layer the client replaces by id, and never the shipped snapshot.
	 *
	 * Regression for thematiq#620: the only call to StockTokensService::getCss()
	 * sat behind the `none` early return, and the stock set is the one set on
	 * `none`, so the resolver never ran.
	 *
	 * @return void
	 *
	 * @spec openspec/specs/nextcloud-variable-mapping/spec.md
	 */
	public function testStylesheetManifestCarriesTheInstanceResolvedStockTokens(): void {
		$block = ':root{--nldesign-color-primary:#00679e;}';
		$this->configureResolvedStockSet(css: $block);

		$styleLog = [];
		$fontLog = [];
		$manifest = $this->buildService(styleLog: $styleLog, fontLog: $fontLog)->getStylesheetManifest('nextcloud');

		$this->assertSame(expected: ['tokens', 'theme-scopes', 'component-scopes'], actual: array_column($manifest['layers'], 'layer'));
		$this->assertSame(expected: 'inline', actual: $manifest['layers'][0]['kind']);
		$this->assertSame(expected: CssInjectionService::STOCK_TOKENS_STYLE_ID, actual: $manifest['layers'][0]['id']);
		$this->assertSame(expected: $block, actual: $manifest['layers'][0]['css']);
		foreach ($manifest['layers'] as $layer) {
			$this->assertStringNotContainsString(
				needle: 'tokens/nextcloud',
				haystack: ($layer['href'] ?? ''),
				message: 'the shipped snapshot is not loaded'
			);
		}
	}//end testStylesheetManifestCarriesTheInstanceResolvedStockTokens()

	/**
	 * A stock page render emits the resolved block inline, before the component
	 * layer, and loads no token file.
	 *
	 * Asserted through `inject()`, the caller the page actually goes through,
	 * so the resolver cannot be wired into the manifest alone.
	 *
	 * @return void
	 *
	 * @spec openspec/specs/nextcloud-variable-mapping/spec.md
	 */
	public function testInjectEmitsTheInstanceResolvedStockTokensOnAStockPage(): void {
		$block = ':root{--nldesign-color-primary:#00679e;}';
		$this->configureResolvedStockSet(css: $block);

		$log = [];
		$service = $this->getMockBuilder(className: CssInjectionService::class)
			->setConstructorArgs(
				[
					new CssInjectionContext(config: $this->config, designSystemService: $this->designSystemService, urlGenerator: $this->urlGenerator, logger: $this->logger),
					new CssInjectionLayers(
						customCssService: $this->customCssService,
						fontService: $this->fontService,
						previewBannerService: $this->previewBannerService,
						brands: new CssInjectionBrands(groupThemingService: $this->groupThemingService, appBrands: $this->appBrands)
					),
					new CssInjectionTokenFiles(
						stockTokens: $this->stockTokens,
						runtimeFiles: $this->runtimeFiles,
						logoLayer: new LogoLayerService(config: $this->config, urlGenerator: $this->urlGenerator, logger: $this->logger, files: $this->runtimeFiles)
					),
				]
			)
			->onlyMethods(['emitStyle', 'emitStylesheetLink', 'emitInlineStyle'])
			->getMock();
		$service->method('emitStyle')->willReturnCallback(
			function (string $file) use (&$log) {
				$log[] = 'file:' . $file;
			}
		);
		$service->method('emitInlineStyle')->willReturnCallback(
			function (string $css, ?string $id = null) use (&$log) {
				$log[] = 'inline:' . (string)$id . ':' . $css;
			}
		);

		$service->inject('user');

		$this->assertSame(
			expected: [
				'inline:' . CssInjectionService::STOCK_TOKENS_STYLE_ID . ':' . $block,
				'file:theme-scopes',
				'file:component-scopes',
			],
			actual: $log
		);
	}//end testInjectEmitsTheInstanceResolvedStockTokensOnAStockPage()

	/**
	 * Point the design-system mock at the nldesign system with no stylesheets,
	 * and at a token-set manifest entry that may carry a `layout` block.
	 *
	 * @param array<string, mixed> $meta The manifest entry of the active set.
	 *
	 * @return void
	 */
	private function configureLayoutSet(array $meta): void {
		$this->designSystemService->method('getTokenSetMeta')->willReturn(array_merge(['design_system' => 'nldesign'], $meta));
		$this->designSystemService->method('getDesignSystem')->willReturn(
			[
				'id' => 'nldesign',
				'name' => 'NL Design System',
				'description' => '',
				'stylesheets' => [],
			]
		);
	}//end configureLayoutSet()

	/**
	 * With no stored choice and a set that names no layout, neither layout
	 * stylesheet is emitted: every set that existed before the options did
	 * renders exactly as it did.
	 *
	 * @spec openspec/specs/workplace-layout/spec.md#requirement-the-light-layout-is-one-conditional-stylesheet
	 * @spec openspec/specs/brand-stripe/spec.md#requirement-the-stripe-is-one-conditional-stylesheet
	 * @spec openspec/specs/workplace-layout/spec.md#scenario-the-default-layout-loads-nothing
	 *
	 * @return void
	 * @spec openspec/specs/workplace-layout/spec.md#scenario-the-default-layout-loads-nothing
	 */
	public function testLayoutStylesheetsAreAbsentByDefault(): void {
		$this->configureAppValues(overrides: ['token_set' => 'rijkshuisstijl']);
		$this->configureLayoutSet(meta: []);

		$styleLog = [];
		$linkLog = [];
		$this->buildService(styleLog: $styleLog, fontLog: $linkLog)->inject('user');

		$this->assertFalse(condition: $this->linksStylesheet(linkLog: $linkLog, file: 'workplace-layout'));
		$this->assertFalse(condition: $this->linksStylesheet(linkLog: $linkLog, file: 'brand-stripe'));
	}//end testLayoutStylesheetsAreAbsentByDefault()

	/**
	 * A set that carries layout defaults wears them while the administrator
	 * has stored no choice, and both stylesheets come after the other toggles.
	 *
	 * @spec openspec/specs/workplace-layout/spec.md#requirement-a-token-set-may-carry-layout-defaults
	 *
	 * @return void
	 */
	public function testASetsLayoutDefaultsEmitBothStylesheets(): void {
		$this->configureAppValues(overrides: ['token_set' => 'zuiddrecht', 'show_menu_labels' => '1']);
		$this->configureLayoutSet(meta: ['layout' => ['workplace_layout' => 'light', 'brand_stripe' => true]]);

		$styleLog = [];
		$linkLog = [];
		$this->buildService(styleLog: $styleLog, fontLog: $linkLog)->inject('user');

		$labels = $this->indexStartingWith(log: $linkLog, prefix: '/custom_apps/thematiq/css/show-menu-labels.css');
		$layout = $this->indexStartingWith(log: $linkLog, prefix: '/custom_apps/thematiq/css/workplace-layout.css');
		$stripe = $this->indexStartingWith(log: $linkLog, prefix: '/custom_apps/thematiq/css/brand-stripe.css');
		$this->assertGreaterThan(minimum: $labels, actual: $layout);
		$this->assertGreaterThan(minimum: $layout, actual: $stripe);
	}//end testASetsLayoutDefaultsEmitBothStylesheets()

	/**
	 * Nextcloud's own menu labels load with Show titles in the top bar on and no workplace apps menu
	 * on the page, and never next to the workplace menu.
	 *
	 * @spec openspec/specs/menu-labels/spec.md
	 *
	 * @return void
	 * @spec openspec/specs/menu-labels/spec.md#scenario-the-workplace-menu-does-not-load-it
	 */
	public function testMenuLabelsLoadOnlyWithoutTheWorkplaceMenu(): void {
		$this->configureAppValues(overrides: ['token_set' => 'zuiddrecht', 'menu.topBarTitles' => 'true']);
		$this->configureLayoutSet(meta: ['layout' => ['workplace_layout' => 'light', 'header_style' => 'workplace']]);

		$styleLog = [];
		$linkLog = [];
		$this->buildService(styleLog: $styleLog, fontLog: $linkLog)->inject(context: 'user', appId: 'files');

		$this->assertFalse(condition: $this->linksStylesheet(linkLog: $linkLog, file: 'show-menu-labels'));
	}//end testMenuLabelsLoadOnlyWithoutTheWorkplaceMenu()

	/**
	 * With the classic header the labels load from `menu.topBarTitles`.
	 *
	 * @spec openspec/specs/menu-labels/spec.md
	 *
	 * @return void
	 * @spec openspec/specs/menu-labels/spec.md#scenario-feature-enabled-loads-css
	 */
	public function testMenuLabelsLoadFromTopBarTitlesWithTheClassicHeader(): void {
		$this->configureAppValues(overrides: ['token_set' => 'zuiddrecht', 'menu.topBarTitles' => 'true']);
		$this->configureLayoutSet(meta: ['layout' => ['workplace_layout' => 'light']]);

		$styleLog = [];
		$linkLog = [];
		$this->buildService(styleLog: $styleLog, fontLog: $linkLog)->inject(context: 'user', appId: 'files');

		$this->assertTrue(condition: $this->linksStylesheet(linkLog: $linkLog, file: 'show-menu-labels'));
	}//end testMenuLabelsLoadFromTopBarTitlesWithTheClassicHeader()

	/**
	 * With `menu.topBarTitles` off the labels stylesheet is not linked.
	 *
	 * @spec openspec/specs/menu-labels/spec.md#scenario-feature-disabled-skips-css
	 *
	 * @return void
	 */
	public function testMenuLabelsAreSkippedWhenTopBarTitlesIsOff(): void {
		$this->configureAppValues(overrides: ['token_set' => 'zuiddrecht', 'menu.topBarTitles' => 'false']);
		$this->configureLayoutSet(meta: ['layout' => ['workplace_layout' => 'light']]);

		$styleLog = [];
		$linkLog = [];
		$this->buildService(styleLog: $styleLog, fontLog: $linkLog)->inject(context: 'user', appId: 'files');

		$this->assertFalse(condition: $this->linksStylesheet(linkLog: $linkLog, file: 'show-menu-labels'));
		$this->assertNotContains(needle: 'show-menu-labels', haystack: $styleLog);
	}//end testMenuLabelsAreSkippedWhenTopBarTitlesIsOff()

	/**
	 * With hide_slogan and `menu.topBarTitles` on, hide-slogan loads before show-menu-labels and both after custom-overrides.
	 *
	 * @spec openspec/specs/menu-labels/spec.md#scenario-css-loading-order-relative-to-other-conditionals
	 *
	 * @return void
	 */
	public function testMenuLabelsLoadAfterHideSloganAndTheCustomOverridesFromTopBarTitles(): void {
		$this->configureAppValues(overrides: ['hide_slogan' => '1', 'menu.topBarTitles' => 'true']);
		$this->runtimeFiles->store()->write('css/custom-overrides-nextcloud.css', ':root {}');
		$this->designSystemService->method('getTokenSetMeta')->willReturn(['design_system' => 'nldesign']);
		$this->designSystemService->method('getDesignSystem')->willReturn(
			[
				'id' => 'nldesign',
				'name' => 'NL Design System',
				'description' => '',
				'stylesheets' => [],
			]
		);

		$styleLog = [];
		$linkLog = [];
		$this->buildService(styleLog: $styleLog, fontLog: $linkLog)->inject(context: 'user', appId: 'files');

		$overrides = $this->indexStartingWith(log: $linkLog, prefix: 'runtime:css/custom-overrides-nextcloud.css');
		$slogan = $this->indexStartingWith(log: $linkLog, prefix: '/custom_apps/thematiq/css/hide-slogan.css?v=');
		$labels = $this->indexStartingWith(log: $linkLog, prefix: '/custom_apps/thematiq/css/show-menu-labels.css?v=');
		$this->assertGreaterThanOrEqual(minimum: 0, actual: $overrides, message: 'the saved overrides are linked');
		$this->assertGreaterThan(minimum: $overrides, actual: $slogan, message: 'hide-slogan loads after custom-overrides');
		$this->assertGreaterThan(minimum: $slogan, actual: $labels, message: 'show-menu-labels loads after hide-slogan');
	}//end testMenuLabelsLoadAfterHideSloganAndTheCustomOverridesFromTopBarTitles()

	/**
	 * On the workplace header with the classic menu style, Nextcloud's own apps menu is on the page,
	 * so Show titles in the top bar gives it its names.
	 *
	 * @spec openspec/specs/apps-menu-settings/spec.md#requirement-show-titles-in-the-top-bar-is-a-theming-choice-of-the-administrator-req-tqmt-005
	 *
	 * @return void
	 * @spec openspec/specs/apps-menu-settings/spec.md#scenario-the-classic-menu-keeps-its-text-labels
	 */
	public function testMenuLabelsLoadWithTheClassicMenuStyleUnderTheWorkplaceHeader(): void {
		$this->configureAppValues(overrides: ['token_set' => 'zuiddrecht', 'menu.topBarTitles' => 'true', 'menu.style' => '"classic"']);
		$this->configureLayoutSet(meta: ['layout' => ['workplace_layout' => 'light', 'header_style' => 'workplace']]);

		$styleLog = [];
		$linkLog = [];
		$this->buildService(styleLog: $styleLog, fontLog: $linkLog)->inject(context: 'user', appId: 'files');

		$this->assertTrue(condition: $this->linksStylesheet(linkLog: $linkLog, file: 'show-menu-labels'));
		$this->assertTrue(condition: $this->linksStylesheet(linkLog: $linkLog, file: 'header-workplace'));
	}//end testMenuLabelsLoadWithTheClassicMenuStyleUnderTheWorkplaceHeader()

	/**
	 * A Deck page with the light layout links only Deck's own sheet, after the
	 * workplace layout; a Files page links none of the app sheets.
	 *
	 * @spec openspec/specs/workplace-layout/spec.md#requirement-the-light-layout-draws-mail-calendar-and-deck-as-the-boards
	 * @spec openspec/specs/workplace-layout/spec.md#scenario-deck-loads-its-sheets
	 *
	 * @return void
	 */
	public function testTheRenderedAppLinksItsOwnWorkplaceStylesheet(): void {
		$this->configureAppValues(overrides: ['token_set' => 'zuiddrecht']);
		$this->configureLayoutSet(meta: ['layout' => ['workplace_layout' => 'light', 'header_style' => 'workplace']]);

		$styleLog = [];
		$linkLog = [];
		$this->buildService(styleLog: $styleLog, fontLog: $linkLog)->inject(context: 'user', appId: 'deck');

		$layout = $this->indexStartingWith(log: $linkLog, prefix: '/custom_apps/thematiq/css/workplace-layout.css');
		$deck = $this->indexStartingWith(log: $linkLog, prefix: '/custom_apps/thematiq/css/workplace-apps/deck.css');
		$header = $this->indexStartingWith(log: $linkLog, prefix: '/custom_apps/thematiq/css/header-workplace.css');
		$this->assertGreaterThan(minimum: $layout, actual: $deck);
		$this->assertGreaterThan(minimum: $header, actual: $deck);
		$this->assertSame(
			expected: ['/custom_apps/thematiq/css/workplace-apps/deck.css'],
			actual: array_values(array_map(fn (string $url) => explode('?', $url)[0], preg_grep('#/css/workplace-apps/#', $linkLog)))
		);

		$styleLog = [];
		$linkLog = [];
		$this->buildService(styleLog: $styleLog, fontLog: $linkLog)->inject(context: 'user', appId: 'activity');

		$this->assertSame(expected: [], actual: preg_grep('#/css/workplace-apps/#', $linkLog));
	}//end testTheRenderedAppLinksItsOwnWorkplaceStylesheet()

	/**
	 * A Notes page with the light layout links Notes' own sheet.
	 *
	 * @spec openspec/specs/workplace-app-sheets/spec.md
	 *
	 * @return void
	 */
	public function testTheNotesPageLinksTheNotesWorkplaceStylesheet(): void {
		$this->configureAppValues(overrides: ['token_set' => 'conduction-new']);
		$this->configureLayoutSet(meta: ['layout' => ['workplace_layout' => 'light', 'header_style' => 'workplace']]);

		$styleLog = [];
		$linkLog = [];
		$this->buildService(styleLog: $styleLog, fontLog: $linkLog)->inject(context: 'user', appId: 'notes');

		$this->assertSame(
			expected: ['/custom_apps/thematiq/css/workplace-apps/notes.css'],
			actual: array_values(array_map(fn (string $url) => explode('?', $url)[0], preg_grep('#/css/workplace-apps/#', $linkLog)))
		);
	}//end testTheNotesPageLinksTheNotesWorkplaceStylesheet()

	/**
	 * A Talk page (app id spreed) with the light layout links Talk's own sheet.
	 *
	 * @spec openspec/specs/workplace-app-sheets/spec.md
	 *
	 * @return void
	 */
	public function testTheTalkPageLinksTheSpreedWorkplaceStylesheet(): void {
		$this->configureAppValues(overrides: ['token_set' => 'conduction-new']);
		$this->configureLayoutSet(meta: ['layout' => ['workplace_layout' => 'light', 'header_style' => 'workplace']]);

		$styleLog = [];
		$linkLog = [];
		$this->buildService(styleLog: $styleLog, fontLog: $linkLog)->inject(context: 'user', appId: 'spreed');

		$this->assertSame(
			expected: ['/custom_apps/thematiq/css/workplace-apps/spreed.css'],
			actual: array_values(array_map(fn (string $url) => explode('?', $url)[0], preg_grep('#/css/workplace-apps/#', $linkLog)))
		);
	}//end testTheTalkPageLinksTheSpreedWorkplaceStylesheet()

	/**
	 * A Tables page with the light layout links Tables' own sheet.
	 *
	 * @spec openspec/specs/workplace-app-sheets/spec.md
	 *
	 * @return void
	 */
	public function testTheTablesPageLinksTheTablesWorkplaceStylesheet(): void {
		$this->configureAppValues(overrides: ['token_set' => 'conduction-new']);
		$this->configureLayoutSet(meta: ['layout' => ['workplace_layout' => 'light', 'header_style' => 'workplace']]);

		$styleLog = [];
		$linkLog = [];
		$this->buildService(styleLog: $styleLog, fontLog: $linkLog)->inject(context: 'user', appId: 'tables');

		$this->assertSame(
			expected: ['/custom_apps/thematiq/css/workplace-apps/tables.css'],
			actual: array_values(array_map(fn (string $url) => explode('?', $url)[0], preg_grep('#/css/workplace-apps/#', $linkLog)))
		);
	}//end testTheTablesPageLinksTheTablesWorkplaceStylesheet()

	/**
	 * A Contacts page with the light layout links Contacts' own sheet.
	 *
	 * @spec openspec/specs/workplace-app-sheets/spec.md
	 *
	 * @return void
	 */
	public function testTheContactsPageLinksTheContactsWorkplaceStylesheet(): void {
		$this->configureAppValues(overrides: ['token_set' => 'conduction-new']);
		$this->configureLayoutSet(meta: ['layout' => ['workplace_layout' => 'light', 'header_style' => 'workplace']]);

		$styleLog = [];
		$linkLog = [];
		$this->buildService(styleLog: $styleLog, fontLog: $linkLog)->inject(context: 'user', appId: 'contacts');

		$this->assertSame(
			expected: ['/custom_apps/thematiq/css/workplace-apps/contacts.css'],
			actual: array_values(array_map(fn (string $url) => explode('?', $url)[0], preg_grep('#/css/workplace-apps/#', $linkLog)))
		);
	}//end testTheContactsPageLinksTheContactsWorkplaceStylesheet()

	/**
	 * A stored choice wins over the set, in both directions: an administrator
	 * can switch a set's layout off, and can give a set without one the light
	 * layout and the stripe.
	 *
	 * @param array<string, string> $stored The stored app values.
	 * @param array<string, mixed> $meta The active set's manifest entry.
	 * @param bool $expectLayout Whether workplace-layout is emitted.
	 * @param bool $expectStripe Whether brand-stripe is emitted.
	 *
	 * @return void
	 *
	 * @spec openspec/specs/workplace-layout/spec.md#requirement-a-token-set-may-carry-layout-defaults
	 */
	#[DataProvider('storedLayoutChoiceProvider')]
	public function testAStoredLayoutChoiceWinsOverTheSet(array $stored, array $meta, bool $expectLayout, bool $expectStripe): void {
		$this->configureAppValues(overrides: array_merge(['token_set' => 'rijkshuisstijl'], $stored));
		$this->configureLayoutSet(meta: $meta);

		$styleLog = [];
		$linkLog = [];
		$this->buildService(styleLog: $styleLog, fontLog: $linkLog)->inject('user');

		$this->assertSame(expected: $expectLayout, actual: $this->linksStylesheet(linkLog: $linkLog, file: 'workplace-layout'));
		$this->assertSame(expected: $expectStripe, actual: $this->linksStylesheet(linkLog: $linkLog, file: 'brand-stripe'));
	}//end testAStoredLayoutChoiceWinsOverTheSet()

	/**
	 * Stored choices against set defaults.
	 *
	 * @return array<string, array{0: array<string, string>, 1: array<string, mixed>, 2: bool, 3: bool}>
	 */
	public static function storedLayoutChoiceProvider(): array {
		$carries = ['layout' => ['workplace_layout' => 'light', 'brand_stripe' => true]];

		return [
			'switched off on a set that carries both' => [['workplace_layout' => 'default', 'brand_stripe' => '0'], $carries, false, false],
			'switched on for a set that carries none' => [['workplace_layout' => 'light', 'brand_stripe' => '1'], [], true, true],
			'an unknown stored layout follows the set' => [['workplace_layout' => 'wide', 'brand_stripe' => 'yes'], [], false, false],
			'only the stripe switched off' => [['brand_stripe' => '0'], $carries, true, false],
		];
	}//end storedLayoutChoiceProvider()

	/**
	 * The stylesheet manifest carries what the set resolves to, so the admin
	 * panel can add or drop the two stylesheets when it swaps sets in place.
	 *
	 * @spec openspec/specs/workplace-layout/spec.md#requirement-a-token-set-may-carry-layout-defaults
	 *
	 * @return void
	 */
	public function testTheManifestCarriesTheResolvedLayout(): void {
		$this->configureAppValues(overrides: ['token_set' => 'nextcloud']);
		$this->configureLayoutSet(meta: ['layout' => ['workplace_layout' => 'light', 'brand_stripe' => true]]);

		$styleLog = [];
		$linkLog = [];
		$manifest = $this->buildService(styleLog: $styleLog, fontLog: $linkLog)->getStylesheetManifest('zuiddrecht');

		$this->assertSame(
			expected: [
				'workplaceLayout' => 'light',
				'brandStripe' => true,
				'navigationWidth' => null,
				'navigationActiveStyle' => 'default',
				'brandStripePlacement' => 'header-and-login',
				'loginWatermark' => true,
				'headerStyle' => 'default',
				'brandStripeEdge' => 'bottom',
				'workplaceBarLogo' => 'emblem',
				'pageWatermark' => false,
				'navigationEntryStyle' => 'default',
				'navigationSettingsIcon' => 'default',
				'surfaceCorners' => 'default',
			],
			actual: $manifest['layout']
		);
	}//end testTheManifestCarriesTheResolvedLayout()

	/**
	 * The manifest names the top-bar scripts from the services that load them, and whether the set
	 * loads each group, so the admin panel knows when a swap cannot do and the page must reload.
	 *
	 * @param array<string, mixed> $layout The set's layout defaults.
	 * @param bool $light Whether the light layout's script loads.
	 * @param bool $header Whether the workplace header's scripts load.
	 *
	 * @return void
	 *
	 * @spec openspec/specs/css-architecture/spec.md
	 */
	#[DataProvider('topBarScriptsProvider')]
	public function testTheManifestNamesTheTopBarScriptsTheSetLoads(array $layout, bool $light, bool $header): void {
		$this->configureAppValues(overrides: ['token_set' => 'nextcloud']);
		$this->configureLayoutSet(meta: ['layout' => $layout]);

		$styleLog = [];
		$linkLog = [];
		$manifest = $this->buildService(styleLog: $styleLog, fontLog: $linkLog)->getStylesheetManifest('zuiddrecht');

		$this->assertSame(
			expected: [
				['scripts' => [HeaderUserService::LIGHT_LAYOUT_SCRIPT], 'loads' => $light],
				['scripts' => array_merge(HeaderUserService::HEADER_SCRIPTS, AppMenuService::SCRIPTS), 'loads' => $header],
			],
			actual: $manifest['topBarScripts']
		);
	}//end testTheManifestNamesTheTopBarScriptsTheSetLoads()

	/**
	 * Layouts with and without each top-bar group.
	 *
	 * @return array<string, array{0: array<string, mixed>, 1: bool, 2: bool}>
	 */
	public static function topBarScriptsProvider(): array {
		return [
			'the workplace top bar' => [['workplace_layout' => 'light', 'header_style' => 'workplace'], true, true],
			'the hairline top bar' => [['workplace_layout' => 'light', 'header_style' => 'hairline'], true, true],
			'the light layout under Nextcloud\'s own header' => [['workplace_layout' => 'light'], true, false],
			'the workplace header named on the default layout' => [['header_style' => 'workplace'], false, false],
			'a set that names no layout' => [[], false, false],
		];
	}//end topBarScriptsProvider()

	/**
	 * A set that carries every newer layout default gets each conditional
	 * stylesheet, in cascade order after the two older ones, and the
	 * navigation width as one inline `:root` variable after the links. A set
	 * that carries none gets none of them (the control).
	 *
	 * @spec openspec/specs/workplace-layout/spec.md#requirement-each-newer-option-is-one-conditional-stylesheet
	 * @spec openspec/specs/workplace-layout/spec.md#scenario-a-set-carrying-every-newer-default-loads-each-stylesheet-and-the-inline-width
	 *
	 * @return void
	 * @spec openspec/specs/workplace-layout/spec.md#scenario-a-set-carrying-every-newer-default-loads-each-stylesheet-and-the-inline-width
	 */
	public function testTheNewerLayoutDefaultsEmitTheirStylesheetsAndTheInlineWidth(): void {
		$this->configureAppValues(overrides: ['token_set' => 'zuiddrecht']);
		$this->configureLayoutSet(
			meta: [
				'layout' => [
					'workplace_layout' => 'light',
					'brand_stripe' => true,
					'navigation_width' => 264,
					'navigation_active_style' => 'soft',
					'brand_stripe_placement' => 'login',
					'login_watermark' => false,
				],
			]
		);

		$log = [];
		$service = $this->getMockBuilder(className: CssInjectionService::class)
			->setConstructorArgs(
				[
					new CssInjectionContext(config: $this->config, designSystemService: $this->designSystemService, urlGenerator: $this->urlGenerator, logger: $this->logger),
					new CssInjectionLayers(
						customCssService: $this->customCssService,
						fontService: $this->fontService,
						previewBannerService: $this->previewBannerService,
						brands: new CssInjectionBrands(groupThemingService: $this->groupThemingService, appBrands: $this->appBrands)
					),
					new CssInjectionTokenFiles(
						stockTokens: $this->stockTokens,
						runtimeFiles: $this->runtimeFiles,
						logoLayer: new LogoLayerService(config: $this->config, urlGenerator: $this->urlGenerator, logger: $this->logger, files: $this->runtimeFiles)
					),
				]
			)
			->onlyMethods(['emitStyle', 'emitStylesheetLink', 'emitInlineStyle'])
			->getMock();
		$service->method('emitStylesheetLink')->willReturnCallback(
			function (string $url) use (&$log) {
				$log[] = 'link:' . $url;
			}
		);
		$service->method('emitInlineStyle')->willReturnCallback(
			function (string $css, ?string $id = null) use (&$log) {
				$log[] = 'inline:' . (string)$id . ':' . $css;
			}
		);

		$service->inject('user');

		$conditional = array_values(
			array_filter(
				$log,
				static fn (string $entry): bool => str_starts_with($entry, 'inline:thematiq-navigation-width')
					|| preg_match(
						'#/css/(workplace-layout|login-watermark-off|brand-stripe|brand-stripe-login-only|brand-stripe-header-only|navigation-width|navigation-active-soft)\.css#',
						$entry
					) === 1
			)
		);
		$this->assertSame(
			expected: [
				'link:/custom_apps/thematiq/css/workplace-layout.css?v=0-0',
				'link:/custom_apps/thematiq/css/login-watermark-off.css?v=0-0',
				'link:/custom_apps/thematiq/css/brand-stripe.css?v=0-0',
				'link:/custom_apps/thematiq/css/brand-stripe-login-only.css?v=0-0',
				'link:/custom_apps/thematiq/css/navigation-width.css?v=0-0',
				'link:/custom_apps/thematiq/css/navigation-active-soft.css?v=0-0',
				'inline:thematiq-navigation-width::root { --thematiq-navigation-width: 264px; }',
			],
			actual: $conditional
		);
	}//end testTheNewerLayoutDefaultsEmitTheirStylesheetsAndTheInlineWidth()

	/**
	 * The control for the test above: a set without a layout block and no
	 * stored choice loads none of the newer stylesheets and no inline width.
	 *
	 * @spec openspec/specs/workplace-layout/spec.md#requirement-each-newer-option-is-one-conditional-stylesheet
	 *
	 * @return void
	 */
	public function testTheNewerLayoutStylesheetsAreAbsentByDefault(): void {
		$this->configureAppValues(overrides: ['token_set' => 'rijkshuisstijl']);
		$this->configureLayoutSet(meta: []);

		$styleLog = [];
		$linkLog = [];
		$this->buildService(styleLog: $styleLog, fontLog: $linkLog)->inject('user');

		foreach (['login-watermark-off', 'brand-stripe-login-only', 'brand-stripe-header-only', 'navigation-width', 'navigation-active-soft'] as $file) {
			$this->assertFalse(condition: $this->linksStylesheet(linkLog: $linkLog, file: $file), message: $file);
		}
	}//end testTheNewerLayoutStylesheetsAreAbsentByDefault()

	/**
	 * The workplace header style loads its stylesheet for a light set that
	 * names it; a set that names it on the default layout, and a set that
	 * names nothing, do not (the controls). The person's layer is asked every
	 * time, with the page's set, and decides from the same stylesheets.
	 *
	 * @param array<string, mixed> $layout The set's layout block.
	 * @param bool $expected Whether the header sheet and the person are emitted.
	 *
	 * @spec openspec/specs/workplace-layout/spec.md#requirement-the-header-style-is-a-layout-option
	 * @spec openspec/specs/workplace-layout/spec.md#requirement-the-workplace-header-shows-the-name-and-the-role
	 *
	 * @return void
	 */
	#[DataProvider('headerStyleProvider')]
	public function testTheWorkplaceHeaderStyleLoadsItsSheetAndItsPerson(array $layout, bool $expected): void {
		$this->configureAppValues(overrides: ['token_set' => 'zuiddrecht']);
		$this->configureLayoutSet(meta: ['layout' => $layout]);

		$headerUser = $this->createMock(type: HeaderUserService::class);
		$headerUser->expects($this->once())->method('inject')->with('zuiddrecht', $this->isInstanceOf(className: LayoutOptionsService::class));

		$links = [];
		$service = $this->getMockBuilder(className: CssInjectionService::class)
			->setConstructorArgs(
				[
					new CssInjectionContext(config: $this->config, designSystemService: $this->designSystemService, urlGenerator: $this->urlGenerator, logger: $this->logger),
					new CssInjectionLayers(
						customCssService: $this->customCssService,
						fontService: $this->fontService,
						previewBannerService: $this->previewBannerService,
						brands: new CssInjectionBrands(groupThemingService: $this->groupThemingService, appBrands: $this->appBrands)
					),
					new CssInjectionTokenFiles(
						stockTokens: $this->stockTokens,
						runtimeFiles: $this->runtimeFiles,
						logoLayer: new LogoLayerService(config: $this->config, urlGenerator: $this->urlGenerator, logger: $this->logger, files: $this->runtimeFiles)
					),
					new CssInjectionChrome(headerUser: $headerUser),
				]
			)
			->onlyMethods(['emitStyle', 'emitStylesheetLink', 'emitInlineStyle'])
			->getMock();
		$service->method('emitStylesheetLink')->willReturnCallback(
			function (string $url) use (&$links) {
				$links[] = $url;
			}
		);

		$service->inject('user');

		$this->assertSame(expected: $expected, actual: $this->linksStylesheet(linkLog: $links, file: 'header-workplace'));
	}//end testTheWorkplaceHeaderStyleLoadsItsSheetAndItsPerson()

	/**
	 * The header style on and off the light layout.
	 *
	 * @return array<string, array{0: array<string, mixed>, 1: bool}>
	 */
	public static function headerStyleProvider(): array {
		return [
			'a light set that names the workplace bar' => [['workplace_layout' => 'light', 'header_style' => 'workplace'], true],
			'the workplace bar named on the default layout' => [['header_style' => 'workplace'], false],
			'a light set that names no header style' => [['workplace_layout' => 'light'], false],
		];
	}//end headerStyleProvider()

	/**
	 * The apps menu's layer is asked on every page with the page's set; it
	 * decides from the same stylesheets as the person's layer.
	 *
	 * @spec openspec/specs/workplace-layout/spec.md#requirement-the-workplace-header-draws-the-apps-menu-of-the-board
	 *
	 * @return void
	 */
	public function testTheAppMenuLayerIsAskedWithThePagesSet(): void {
		$this->configureAppValues(overrides: ['token_set' => 'zuiddrecht']);
		$this->configureLayoutSet(meta: ['layout' => ['workplace_layout' => 'light', 'header_style' => 'workplace']]);

		$appMenu = $this->createMock(type: AppMenuService::class);
		$appMenu->expects($this->once())->method('inject')->with('zuiddrecht', $this->isInstanceOf(className: LayoutOptionsService::class));

		$service = $this->getMockBuilder(className: CssInjectionService::class)
			->setConstructorArgs(
				[
					new CssInjectionContext(config: $this->config, designSystemService: $this->designSystemService, urlGenerator: $this->urlGenerator, logger: $this->logger),
					new CssInjectionLayers(
						customCssService: $this->customCssService,
						fontService: $this->fontService,
						previewBannerService: $this->previewBannerService,
						brands: new CssInjectionBrands(groupThemingService: $this->groupThemingService, appBrands: $this->appBrands)
					),
					new CssInjectionTokenFiles(
						stockTokens: $this->stockTokens,
						runtimeFiles: $this->runtimeFiles,
						logoLayer: new LogoLayerService(config: $this->config, urlGenerator: $this->urlGenerator, logger: $this->logger, files: $this->runtimeFiles)
					),
					new CssInjectionChrome(appMenu: $appMenu),
				]
			)
			->onlyMethods(['emitStyle', 'emitStylesheetLink', 'emitInlineStyle'])
			->getMock();

		$service->inject('user');
	}//end testTheAppMenuLayerIsAskedWithThePagesSet()
	/**
	 * With a token set active and no opt-in page feature on, the theme reaches
	 * the page as stylesheets and style headers only: every emission goes
	 * through the three style seams, and the class has no call that adds a script.
	 *
	 * @return void
	 *
	 * @spec openspec/specs/css-architecture/spec.md#requirement-the-theme-adds-no-script-to-an-ordinary-page
	 * @spec openspec/specs/css-architecture/spec.md#scenario-an-ordinary-page-under-a-theme
	 */
	public function testAnOrdinaryPageGetsStylesheetsAndHeadersOnly(): void {
		$this->configureAppValues(overrides: ['token_set' => 'rijkshuisstijl']);
		$this->designSystemService->method('getTokenSetMeta')->willReturn(['design_system' => 'nldesign']);
		$this->designSystemService->method('getDesignSystem')->willReturn(
			['id' => 'nldesign', 'name' => 'NL Design System', 'description' => '', 'stylesheets' => ['systems/nldesign/defaults', 'systems/nldesign/overrides']]
		);

		$styleLog = [];
		$fontLog = [];
		$this->buildService(styleLog: $styleLog, fontLog: $fontLog)->inject('user');

		$this->assertContains(needle: 'tokens/rijkshuisstijl', haystack: $styleLog);
		$this->assertContains(needle: 'systems/nldesign/overrides', haystack: $styleLog);

		$source = (string)file_get_contents((new \ReflectionClass(CssInjectionService::class))->getFileName());
		foreach (['addScript(', 'addInitScript(', 'addTranslations(', "tag: 'script'", '<script'] as $script) {
			$this->assertStringNotContainsString(needle: $script, haystack: $source, message: 'the theme layer must not add a script');
		}
	}//end testAnOrdinaryPageGetsStylesheetsAndHeadersOnly()
}//end class
