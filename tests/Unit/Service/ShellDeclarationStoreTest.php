<?php

/**
 * The shell tokens document answers the same with the kept declarations as without.
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V.
 *
 * @category  Test
 * @package   OCA\Thematiq\Tests\Unit\Service
 * @author    Conduction <info@conduction.nl>
 * @copyright 2026 Conduction B.V.
 * @license   EUPL-1.2 https://joinup.ec.europa.eu/collection/eupl/eupl-text-eupl-12
 * @link      https://github.com/ConductionNL/thematiq
 *
 * @spec openspec/specs/shell-tokens/spec.md#requirement-another-product-reads-the-active-shell-tokens
 */

declare(strict_types=1);

namespace OCA\Thematiq\Tests\Unit\Service;

use OCA\Thematiq\Service\ActiveTokenSetService;
use OCA\Thematiq\Service\ContrastService;
use OCA\Thematiq\Service\CssParserService;
use OCA\Thematiq\Service\CustomOverridesService;
use OCA\Thematiq\Service\DesignSystemService;
use OCA\Thematiq\Service\LogoLayerService;
use OCA\Thematiq\Service\RuntimeFile\RuntimeFileLocator;
use OCA\Thematiq\Service\ShellDeclarationStore;
use OCA\Thematiq\Service\ShellLogoSources;
use OCA\Thematiq\Service\ShellRoleMapper;
use OCA\Thematiq\Service\ShellSetSources;
use OCA\Thematiq\Service\ShellTokenService;
use OCA\Thematiq\Service\ShellValueSources;
use OCA\Thematiq\Service\ShippedTokenSetAuditService;
use OCA\Thematiq\Service\StockTokensService;
use OCA\Thematiq\Service\TokenSetService;
use OCP\IConfig;
use OCP\IURLGenerator;
use PHPUnit\Framework\TestCase;
use RuntimeException;

/**
 * Every shipped set, with and without the administrator's own values and the
 * stock theme, is answered byte for byte the same through the store as
 * through the full resolver: on the read that fills the store and on the
 * reads that use it.
 *
 * @spec openspec/specs/shell-tokens/spec.md#requirement-another-product-reads-the-active-shell-tokens
 */
class ShellDeclarationStoreTest extends TestCase {

	/**
	 * The app config values, shared by every service built in one test.
	 *
	 * @var array<string, string>
	 */
	private array $appConfig = [];

	/**
	 * Start every test with an empty app config.
	 *
	 * @return void
	 */
	protected function setUp(): void {
		parent::setUp();
		$this->appConfig = ['installed_version' => '9.9.9'];
	}//end setUp()

	/**
	 * An IConfig backed by this test's app config.
	 *
	 * @return IConfig The config.
	 */
	private function config(): IConfig {
		$config = $this->createMock(originalClassName: IConfig::class);
		$config->method('getAppValue')->willReturnCallback(
			fn (string $app, string $key, string $default = ''): string => ($this->appConfig[$key] ?? $default)
		);
		$config->method('setAppValue')->willReturnCallback(
			function (string $app, string $key, string $value): void {
				$this->appConfig[$key] = $value;
			}
		);

		return $config;
	}//end config()

	/**
	 * Build the service for one instance state.
	 *
	 * @param string $active The configured token set id.
	 * @param bool $withStore Whether the declaration store is wired.
	 * @param array<string, string> $overrides The administrator's own values.
	 * @param array<string, string> $stock The stock theme's live tokens.
	 *
	 * @return ShellTokenService The service.
	 */
	private function service(string $active, bool $withStore, array $overrides = [], array $stock = []): ShellTokenService {
		$appPath = dirname(__DIR__, 3);

		$activeSet = $this->createMock(originalClassName: ActiveTokenSetService::class);
		$activeSet->method('getActive')->willReturn($active);

		$tokenSets = $this->createMock(originalClassName: TokenSetService::class);
		$tokenSets->method('getAppPath')->willReturn($appPath);
		$tokenSets->method('isValidTokenSet')->willReturnCallback(
			static fn (string $tokenSetId): bool => is_file($appPath . '/css/tokens/' . $tokenSetId . '.css')
		);

		$designSystems = $this->createMock(originalClassName: DesignSystemService::class);
		$designSystems->method('getTokenSetMeta')->willReturn([]);

		$overridesService = $this->createMock(originalClassName: CustomOverridesService::class);
		$overridesService->method('read')->willReturn($overrides);

		$stockTokens = $this->createMock(originalClassName: StockTokensService::class);
		$stockTokens->method('getTokens')->willReturn($stock);

		$logos = $this->createMock(originalClassName: LogoLayerService::class);
		$logos->method('shippedLogo')->willReturn(null);

		$files = $this->createMock(originalClassName: RuntimeFileLocator::class);

		$urlGenerator = $this->createMock(originalClassName: IURLGenerator::class);
		$urlGenerator->method('linkToRoute')->willThrowException(new RuntimeException('no theming'));

		$store = null;
		if ($withStore === true) {
			$store = new ShellDeclarationStore(config: $this->config());
		}

		return new ShellTokenService(
			setSources: new ShellSetSources(
				activeSet: $activeSet,
				tokenSets: $tokenSets,
				designSystems: $designSystems,
				overrides: $overridesService
			),
			valueSources: new ShellValueSources(
				declarations: new ShippedTokenSetAuditService(contrast: new ContrastService(), parser: new CssParserService()),
				stockTokens: $stockTokens,
				mapper: new ShellRoleMapper(colours: new ContrastService()),
				store: $store
			),
			logoSources: new ShellLogoSources(
				logos: $logos,
				files: $files,
				config: $this->config(),
				urlGenerator: $urlGenerator
			)
		);
	}//end service()

	/**
	 * Every shipped set's document is identical through the store, filled and kept.
	 *
	 * @return void
	 */
	public function testEveryShippedSetAnswersTheSameThroughTheStore(): void {
		$paths = glob(dirname(__DIR__, 3) . '/css/tokens/*.css');
		if ($paths === false) {
			$paths = [];
		}

		$sets = array_map(static fn (string $path): string => basename($path, '.css'), $paths);
		$this->assertGreaterThan(expected: 10, actual: count($sets));

		$variants = [
			[[], []],
			[['--color-primary' => '#123456', '--nldesign-component-button-primary-action-background-color' => '#654321'], []],
			[[], ['--color-primary' => '#00679e', '--color-main-text' => '#222222']],
		];
		foreach ($sets as $set) {
			foreach ($variants as $index => [$overrides, $stock]) {
				$this->appConfig = ['installed_version' => '9.9.9'];
				$expected = $this->service(active: $set, withStore: false, overrides: $overrides, stock: $stock)->document();
				$filled = $this->service(active: $set, withStore: true, overrides: $overrides, stock: $stock)->document();
				$this->assertArrayHasKey(key: ShellDeclarationStore::STORE_KEY, array: $this->appConfig, message: $set);
				$kept = $this->service(active: $set, withStore: true, overrides: $overrides, stock: $stock)->document();

				$this->assertSame(expected: $expected, actual: $filled, message: $set . ' filled ' . $index);
				$this->assertSame(expected: $expected, actual: $kept, message: $set . ' kept ' . $index);
			}
		}
	}//end testEveryShippedSetAnswersTheSameThroughTheStore()

	/**
	 * A kept entry is used while its key matches and resolved again when the version moves.
	 *
	 * @return void
	 */
	public function testTheKeptDeclarationsFollowTheirKey(): void {
		$store = new ShellDeclarationStore(config: $this->config());
		$appPath = dirname(__DIR__, 3);
		$calls = 0;
		$resolve = static function () use (&$calls): array {
			$calls++;
			return ['--color-primary' => '#111111', '--not-read' => 'x'];
		};

		$first = $store->declarations(appPath: $appPath, id: 'zuiddrecht', names: ['--color-primary'], resolve: $resolve);
		$second = $store->declarations(appPath: $appPath, id: 'zuiddrecht', names: ['--color-primary'], resolve: $resolve);
		$this->assertSame(expected: ['--color-primary' => '#111111'], actual: $first);
		$this->assertSame(expected: $first, actual: $second);
		$this->assertSame(expected: 1, actual: $calls);

		$store->declarations(appPath: $appPath, id: 'rijkshuisstijl', names: ['--color-primary'], resolve: $resolve);
		$this->assertSame(expected: 2, actual: $calls, message: 'another set resolves');

		$this->appConfig['installed_version'] = '9.9.10';
		$store->declarations(appPath: $appPath, id: 'rijkshuisstijl', names: ['--color-primary'], resolve: $resolve);
		$this->assertSame(expected: 3, actual: $calls, message: 'an update resolves');

		$this->appConfig[ShellDeclarationStore::STORE_KEY] = '{"key":';
		$store->declarations(appPath: $appPath, id: 'rijkshuisstijl', names: ['--color-primary'], resolve: $resolve);
		$this->assertSame(expected: 4, actual: $calls, message: 'an unreadable entry resolves');
	}//end testTheKeptDeclarationsFollowTheirKey()

	/**
	 * An uploaded set is always resolved in full and never kept.
	 *
	 * @return void
	 */
	public function testAnUploadedSetIsNeverKept(): void {
		$store = new ShellDeclarationStore(config: $this->config());
		$calls = 0;
		$resolve = static function () use (&$calls): array {
			$calls++;
			return ['--color-primary' => '#111111', '--other' => 'y'];
		};

		foreach ([1, 2] as $expected) {
			$result = $store->declarations(appPath: dirname(__DIR__, 3), id: 'custom-ours', names: ['--color-primary'], resolve: $resolve);
			$this->assertSame(expected: ['--color-primary' => '#111111', '--other' => 'y'], actual: $result);
			$this->assertSame(expected: $expected, actual: $calls);
		}

		$this->assertArrayNotHasKey(key: ShellDeclarationStore::STORE_KEY, array: $this->appConfig);
	}//end testAnUploadedSetIsNeverKept()

	/**
	 * The mapper's names hold every source it reads, each once.
	 *
	 * @return void
	 */
	public function testTheMapperListsTheNamesItReads(): void {
		$names = (new ShellRoleMapper(colours: new ContrastService()))->readNames();

		$this->assertSame(expected: array_values(array_unique($names)), actual: $names);
		$expected = ['--color-primary', '--nldesign-color-action', '--nldesign-color-primary-hover', '--thematiq-shell-menu', '--nldesign-font-family'];
		foreach ($expected as $name) {
			$this->assertContains(needle: $name, haystack: $names);
		}
	}//end testTheMapperListsTheNamesItReads()
}//end class
