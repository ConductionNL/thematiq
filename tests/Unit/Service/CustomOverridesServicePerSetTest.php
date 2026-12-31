<?php

/**
 * Unit tests for which overrides file CustomOverridesService reads and writes.
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V.
 */

declare(strict_types=1);

namespace OCA\Thematiq\Tests\Unit\Service;

use OCA\Thematiq\Service\ContrastService;
use OCA\Thematiq\Service\CssParserService;
use OCA\Thematiq\Service\CustomOverridesService;
use OCA\Thematiq\Service\DarkPaletteService;
use OCA\Thematiq\Service\DesignSystemService;
use OCA\Thematiq\Service\OverridesCssBuilder;
use OCA\Thematiq\Service\OverridesSetContext;
use OCA\Thematiq\Service\OverridesStorage;
use OCA\Thematiq\Service\RuntimeFile\DirectoryRuntimeFileStore;
use OCA\Thematiq\Tests\Unit\Support\FileList;
use OCP\App\IAppManager;
use OCP\IConfig;
use PHPUnit\Framework\TestCase;
use Psr\Log\LoggerInterface;

/**
 * A set on no design system — the stock set and every theme saved off it —
 * keeps its edits in a file of its own, so a value pinned on another theme can
 * never show on stock. These pin which file each kind of set reads and writes.
 */
class CustomOverridesServicePerSetTest extends TestCase {

	/**
	 * Temporary app root with a token-sets.json.
	 *
	 * @var string
	 */
	private string $appDir;

	/**
	 * The app values, by key.
	 *
	 * @var array<string, string>
	 */
	private array $values = [];

	/**
	 * The service under test.
	 *
	 * @var CustomOverridesService
	 */
	private CustomOverridesService $service;

	/**
	 * Set up each test.
	 *
	 * @return void
	 */
	protected function setUp(): void {
		parent::setUp();

		$this->appDir = sys_get_temp_dir() . '/thematiq-perset-' . bin2hex(random_bytes(4));
		mkdir($this->appDir . '/css', 0777, true);
		file_put_contents(
			$this->appDir . '/token-sets.json',
			json_encode(
				[
					['id' => 'nextcloud', 'name' => 'Nextcloud (Base)', 'design_system' => 'none'],
					['id' => 'amsterdam', 'name' => 'Amsterdam', 'design_system' => 'nldesign'],
				]
			)
		);

		$appManager = $this->createMock(type: IAppManager::class);
		$appManager->method('getAppPath')->willReturn($this->appDir);

		$config = $this->createMock(type: IConfig::class);
		$config->method('getAppValue')->willReturnCallback(
			fn (string $app, string $key, $default = '') => ($this->values[$key] ?? $default)
		);

		$parser = new CssParserService();
		$darkPalette = new DarkPaletteService(
			contrast: new ContrastService(),
			parser: $parser,
			appManager: $appManager,
			logger: $this->createMock(type: LoggerInterface::class)
		);

		$this->service = new CustomOverridesService(
			storage: new OverridesStorage(
				store: new DirectoryRuntimeFileStore(root: $appManager->getAppPath('thematiq')),
				cssParser: $parser,
				darkPalette: $darkPalette
			),
			setContext: new OverridesSetContext(
				config: $config,
				designSystems: new DesignSystemService(appManager: $appManager, config: $config)
			)
		);
	}//end setUp()

	/**
	 * Clean up after each test.
	 *
	 * @return void
	 */
	protected function tearDown(): void {
		foreach (FileList::glob(pattern: $this->appDir . '/css/*') as $file) {
			unlink($file);
		}

		rmdir($this->appDir . '/css');
		unlink($this->appDir . '/token-sets.json');
		rmdir($this->appDir);
		parent::tearDown();
	}//end tearDown()

	/**
	 * The file name each kind of set is given.
	 *
	 * @return void
	 */
	public function testFileForNamesAFileOfItsOwnOnlyForASetOnNoDesignSystem(): void {
		$this->assertSame(expected: 'custom-overrides', actual: CustomOverridesService::fileFor(tokenSet: 'amsterdam', designSystemId: 'nldesign'));
		$this->assertSame(
			expected: 'custom-overrides-nextcloud',
			actual: CustomOverridesService::fileFor(tokenSet: 'nextcloud', designSystemId: 'nldesign')
		);
		$this->assertSame(
			expected: 'custom-overrides-custom-openwoo',
			actual: CustomOverridesService::fileFor(tokenSet: 'custom-openwoo', designSystemId: 'none')
		);
		$this->assertSame(
			expected: 'custom-overrides-custom-openwoo',
			actual: CustomOverridesService::fileFor(tokenSet: 'Custom-Open/Woo', designSystemId: 'none')
		);
	}//end testFileForNamesAFileOfItsOwnOnlyForASetOnNoDesignSystem()

	/**
	 * The stock set writes its own file, and the shared file is untouched.
	 *
	 * @return void
	 */
	public function testTheStockSetWritesItsOwnFile(): void {
		$this->service->write(tokens: ['--color-primary' => '#112233'], tokenSet: 'nextcloud');

		$this->assertFileExists(filename: $this->appDir . '/css/custom-overrides-nextcloud.css');
		$this->assertFileDoesNotExist(filename: $this->appDir . '/css/custom-overrides.css');
		$this->assertSame(expected: ['--color-primary' => '#112233'], actual: $this->service->read(tokenSet: 'nextcloud'));
	}//end testTheStockSetWritesItsOwnFile()

	/**
	 * The Typography tab's "Heading font weight" saves as --font-weight-heading in
	 * the overrides file, and a reset of that row (a save without it) takes it out
	 * again, so the set's own value applies once more.
	 *
	 * @spec openspec/specs/token-editor-ui/spec.md#requirement-font-family-size-and-weight-come-from-the-house-style
	 *
	 * @return void
	 * @spec openspec/specs/token-editor-ui/spec.md#scenario-an-administrator-overrides-the-heading-weight
	 */
	public function testTheHeadingWeightIsSavedAndAResetHandsItBackToTheSet(): void {
		$this->service->write(tokens: ['--font-weight-heading' => '800', '--color-primary' => '#445566'], tokenSet: 'amsterdam');

		$file = (string)file_get_contents($this->appDir . '/css/custom-overrides.css');
		$this->assertMatchesRegularExpression(pattern: '/--font-weight-heading:\s*800\b/', string: $file);
		$this->assertSame(expected: '800', actual: $this->service->read(tokenSet: 'amsterdam')['--font-weight-heading']);

		$this->service->write(tokens: ['--color-primary' => '#445566'], tokenSet: 'amsterdam');

		$this->assertStringNotContainsString(
			needle: '--font-weight-heading',
			haystack: (string)file_get_contents($this->appDir . '/css/custom-overrides.css')
		);
		$this->assertSame(expected: ['--color-primary' => '#445566'], actual: $this->service->read(tokenSet: 'amsterdam'));
	}//end testTheHeadingWeightIsSavedAndAResetHandsItBackToTheSet()

	/**
	 * A set on a design system shares the one file, and the stock set does
	 * not see what it pinned.
	 *
	 * @return void
	 */
	public function testASetOnADesignSystemSharesTheFileAndStockDoesNotSeeIt(): void {
		$this->service->write(tokens: ['--color-primary' => '#445566'], tokenSet: 'amsterdam');

		$this->assertFileExists(filename: $this->appDir . '/css/custom-overrides.css');
		$this->assertSame(expected: [], actual: $this->service->read(tokenSet: 'nextcloud'));
	}//end testASetOnADesignSystemSharesTheFileAndStockDoesNotSeeIt()

	/**
	 * With the shipped `utrecht` set active and one override saved, the
	 * override wins for that one token, every other token keeps the set's
	 * value, and the set's own token file is not touched
	 * (closing-round-scenarios task 1.3, cat-starter-templates).
	 *
	 * The cascade is CssInjectionService's: the overrides file loads after the
	 * set (CssInjectionServiceTest::testCustomOverridesAlwaysLoadedLast), so
	 * the effective tokens are the set's, replaced by the file's.
	 *
	 * @return void
	 *
	 * @spec openspec/specs/custom-css-overrides/spec.md#requirement-custom-overrides-file
	 */
	public function testAnOverrideOnUtrechtWinsAndLeavesTheSetAlone(): void {
		file_put_contents(
			$this->appDir . '/token-sets.json',
			json_encode(
				[
					['id' => 'nextcloud', 'name' => 'Nextcloud (Base)', 'design_system' => 'none'],
					['id' => 'utrecht', 'name' => 'Gemeente Utrecht', 'design_system' => 'nldesign'],
				]
			)
		);
		$this->values['token_set'] = 'utrecht';
		mkdir($this->appDir . '/css/tokens', 0777, true);
		$setFile = $this->appDir . '/css/tokens/utrecht.css';
		copy(__DIR__ . '/../../../css/tokens/utrecht.css', $setFile);
		$before = hash_file('sha256', $setFile);
		$setTokens = (new CssParserService())->parseRootBlock((string)file_get_contents($setFile));
		$this->assertSame(expected: '#24578F', actual: $setTokens['--nldesign-color-primary']);

		try {
			$this->service->write(tokens: ['--color-primary' => '#7a1f3d']);

			$this->assertSame(expected: ['--color-primary' => '#7a1f3d'], actual: $this->service->read(), message: 'Only the one override is saved.');

			$overridesCss = (string)file_get_contents($this->appDir . '/css/custom-overrides.css');
			$declared = (new CssParserService())->parseRootBlock($overridesCss);
			$this->assertSame(expected: ['--color-primary'], actual: array_keys($declared), message: 'The overrides file declares the one token and nothing else.');
			$this->assertStringContainsString(needle: '--color-primary: #7a1f3d !important;', haystack: $overridesCss, message: 'The override wins over the set.');
			$this->assertSame(
				expected: [],
				actual: array_intersect_key($setTokens, array_diff_key($declared, ['--color-primary' => true])),
				message: 'No other token of the set is redeclared, so every other token keeps the set value.'
			);
			$this->assertSame(expected: $before, actual: hash_file('sha256', $setFile), message: 'utrecht.css is unchanged.');
		} finally {
			unlink($setFile);
			rmdir($this->appDir . '/css/tokens');
		}
	}//end testAnOverrideOnUtrechtWinsAndLeavesTheSetAlone()

	/**
	 * Without a set named, the instance's active set is meant.
	 *
	 * @return void
	 */
	public function testNoSetNamedMeansTheActiveSet(): void {
		$this->values['token_set'] = 'nextcloud';
		$this->service->ensureExists();

		$this->assertFileExists(filename: $this->appDir . '/css/custom-overrides-nextcloud.css');
		$this->assertSame(expected: [], actual: $this->service->read());
	}//end testNoSetNamedMeansTheActiveSet()

	/**
	 * A freshly created overrides file is valid CSS that declares nothing, so it changes no styling.
	 *
	 * @spec openspec/specs/css-architecture/spec.md#scenario-custom-overrides-file-initially-empty
	 *
	 * @return void
	 */
	public function testAFreshOverridesFileDeclaresNothing(): void {
		$this->values['token_set'] = 'nextcloud';
		$this->service->ensureExists();

		$css = (string)file_get_contents($this->appDir . '/css/custom-overrides-nextcloud.css');
		$code = trim((string)preg_replace('#/\*.*?\*/#s', '', $css));

		$this->assertNotSame(expected: '', actual: trim($css), message: 'the file exists and says what it is');
		$this->assertSame(expected: 0, actual: preg_match('/[a-z-]+\s*:[^{]*;/i', $code), message: 'no declaration is written');
		$this->assertSame(expected: substr_count($code, '{'), actual: substr_count($code, '}'), message: 'the braces balance');
		$this->assertSame(expected: [], actual: $this->service->read());
	}//end testAFreshOverridesFileDeclaresNothing()

	/**
	 * The overrides file is the only store: writing, reading and creating it
	 * never writes or deletes an app config value, so a file that survives a
	 * disable/enable cycle is all a re-enabled app needs.
	 *
	 * @spec openspec/specs/custom-css-overrides/spec.md#scenario-token-overrides-survive-app-reinstall-if-css-directory-is-preserved
	 *
	 * @return void
	 */
	public function testOverridesLiveInTheFileAndNeverInAppConfig(): void {
		$appManager = $this->createMock(type: IAppManager::class);
		$appManager->method('getAppPath')->willReturn($this->appDir);
		$config = $this->createMock(type: IConfig::class);
		$config->method('getAppValue')->willReturnCallback(
			fn (string $app, string $key, $default = '') => (match ($key === 'token_set') {
				true => 'amsterdam', default => $default
			})
		);
		$config->expects($this->never())->method('setAppValue');
		$config->expects($this->never())->method('deleteAppValue');
		$parser = new CssParserService();
		$service = new CustomOverridesService(
			storage: new OverridesStorage(
				store: new DirectoryRuntimeFileStore(root: $this->appDir),
				cssParser: $parser,
				darkPalette: new DarkPaletteService(
					contrast: new ContrastService(),
					parser: $parser,
					appManager: $appManager,
					logger: $this->createMock(type: LoggerInterface::class)
				)
			),
			setContext: new OverridesSetContext(
				config: $config,
				designSystems: new DesignSystemService(appManager: $appManager, config: $config)
			)
		);

		$service->ensureExists();
		$service->write(tokens: ['--color-primary' => '#445566']);

		// The value comes back from the file alone.
		$this->assertSame(expected: ['--color-primary' => '#445566'], actual: $service->read());
		$this->assertStringContainsString(
			needle: '--color-primary: #445566',
			haystack: (string)file_get_contents($this->appDir . '/css/custom-overrides.css')
		);
	}//end testOverridesLiveInTheFileAndNeverInAppConfig()

	/**
	 * A colour token nobody overrode gets the dark value the active set's dark
	 * variant gives the token it maps to; an override's derived value wins over it.
	 *
	 * @return void
	 */
	public function testTheDarkValueOfATokenNobodyOverrodeComesFromTheSetsDarkVariant(): void {
		$this->values['token_set'] = 'zuiddrecht';
		$dark = $this->service->derivedDark();

		self::assertSame(expected: '#1d1f23', actual: ($dark['--color-background-hover'] ?? null));
		self::assertSame(expected: '#24272d', actual: ($dark['--color-border'] ?? null));
		self::assertArrayNotHasKey(key: '--border-radius', array: $dark);

		$this->service->write(tokens: ['--color-background-hover' => '#e0e0e0']);
		$derived = $this->service->derivedDark()['--color-background-hover'];
		self::assertNotSame(expected: '#1d1f23', actual: $derived);
	}//end testTheDarkValueOfATokenNobodyOverrodeComesFromTheSetsDarkVariant()

	/**
	 * A service built without the set lookup knows no set, so only overrides get one.
	 *
	 * @return void
	 */
	public function testWithoutTheSetLookupOnlyOverridesGetADarkValue(): void {
		$parser = new CssParserService();
		$appManager = $this->createMock(type: IAppManager::class);
		$appManager->method('getAppPath')->willReturn($this->appDir);
		$service = new CustomOverridesService(
			storage: new OverridesStorage(
				store: new DirectoryRuntimeFileStore(root: $this->appDir),
				cssParser: $parser,
				darkPalette: new DarkPaletteService(
					contrast: new ContrastService(),
					parser: $parser,
					appManager: $appManager,
					logger: $this->createMock(type: LoggerInterface::class)
				)
			)
		);

		self::assertSame(expected: [], actual: $service->derivedDark());
	}//end testWithoutTheSetLookupOnlyOverridesGetADarkValue()

	/**
	 * The download of a set without an overrides file is an empty `:root` under the header; with one, the file.
	 *
	 * @return void
	 */
	public function testTheRawContentOfASetWithoutAFileIsAnEmptyRoot(): void {
		$this->assertSame(
			expected: OverridesCssBuilder::CSS_HEADER . PHP_EOL . ':root {}' . PHP_EOL,
			actual: $this->service->getRawContent(tokenSet: 'nextcloud')
		);

		$this->service->write(tokens: ['--color-primary' => '#112233'], tokenSet: 'nextcloud');
		$this->assertSame(
			expected: file_get_contents($this->appDir . '/css/custom-overrides-nextcloud.css'),
			actual: $this->service->getRawContent(tokenSet: 'nextcloud')
		);
	}//end testTheRawContentOfASetWithoutAFileIsAnEmptyRoot()
}//end class
