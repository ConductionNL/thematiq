<?php

/**
 * Unit tests for the format and lifecycle of the custom overrides file.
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
 * What a save writes into custom-overrides.css, what a read gives back, and
 * what is left when everything is reset or the file is deleted.
 */
class CustomOverridesFileFormatTest extends TestCase {

	/**
	 * Temporary app root with a token-sets.json.
	 *
	 * @var string
	 */
	private string $appDir;

	/**
	 * The service under test.
	 *
	 * @var CustomOverridesService
	 */
	private CustomOverridesService $service;

	/**
	 * Set up each test with `amsterdam` (a set on nldesign, so the shared file) active.
	 *
	 * @return void
	 */
	protected function setUp(): void {
		parent::setUp();

		$this->appDir = sys_get_temp_dir() . '/thematiq-format-' . bin2hex(random_bytes(4));
		mkdir($this->appDir . '/css', 0777, true);
		file_put_contents(
			$this->appDir . '/token-sets.json',
			json_encode([['id' => 'amsterdam', 'name' => 'Amsterdam', 'design_system' => 'nldesign']])
		);

		$appManager = $this->createStub(type: IAppManager::class);
		$appManager->method('getAppPath')->willReturn($this->appDir);

		$config = $this->createMock(type: IConfig::class);
		$config->method('getAppValue')->willReturnCallback(
			fn (string $app, string $key, $default = '') => (match ($key) {
				'token_set' => 'amsterdam', default => $default
			})
		);
		// The file is the only store: nothing here may touch app config.
		$config->expects($this->never())->method('setAppValue');
		$config->expects($this->never())->method('deleteAppValue');

		$parser = new CssParserService();
		$this->service = new CustomOverridesService(
			storage: new OverridesStorage(
				store: new DirectoryRuntimeFileStore(root: $this->appDir),
				cssParser: $parser,
				darkPalette: new DarkPaletteService(
					contrast: new ContrastService(),
					parser: $parser,
					appManager: $appManager,
					logger: $this->createStub(type: LoggerInterface::class)
				)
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
	 * The path of the shared overrides file.
	 *
	 * @return string
	 */
	private function file(): string {
		return $this->appDir . '/css/custom-overrides.css';
	}//end file()

	/**
	 * The lines of the file's `:root` block, without the braces.
	 *
	 * @param string $css The file content.
	 *
	 * @return array<int, string>
	 */
	private function rootLines(string $css): array {
		$this->assertSame(expected: 1, actual: preg_match('/:root\s*\{([^}]*)\}/', $css, $match), message: 'The file has one :root block.');

		return array_values(array_filter(array_map('trim', explode("\n", $match[1])), static fn (string $line): bool => $line !== ''));
	}//end rootLines()

	/**
	 * A save writes the header comment first and one `!important` line per
	 * saved token in the `:root` block, and drops a name the editor does not know.
	 *
	 * @spec openspec/specs/custom-css-overrides/spec.md#scenario-file-is-written-by-the-save-endpoint
	 *
	 * @return void
	 */
	public function testASaveWritesTheHeaderAndOneImportantLinePerToken(): void {
		$this->service->write(
			tokens: ['--color-primary' => '#c00000', '--color-error' => '#b30000', '--not-a-registry-token' => '#123456']
		);

		$css = (string)file_get_contents($this->file());
		$this->assertStringStartsWith(prefix: OverridesCssBuilder::CSS_HEADER, string: $css);
		$this->assertSame(
			expected: ['--color-primary: #c00000 !important;', '--color-error: #b30000 !important;'],
			actual: $this->rootLines(css: $css)
		);
		$this->assertStringNotContainsString(needle: '--not-a-registry-token', haystack: $css);
	}//end testASaveWritesTheHeaderAndOneImportantLinePerToken()

	/**
	 * A brand colour saved with its own dark value gets that value in both dark
	 * scopes, below the `:root` block.
	 *
	 * @spec openspec/specs/custom-css-overrides/spec.md#scenario-file-is-written-by-the-save-endpoint
	 *
	 * @return void
	 */
	public function testABrandColourGetsItsDarkValueInBothDarkScopesBelowTheRoot(): void {
		$this->service->write(tokens: ['--color-primary' => '#c00000'], darkTokens: ['--color-primary' => '#ff8080']);

		$css = (string)file_get_contents($this->file());
		$root = strpos($css, ':root');
		$media = strpos($css, '@media (prefers-color-scheme: dark)');
		$themed = strpos($css, 'body[data-theme-dark]');
		$this->assertIsInt(actual: $media, message: 'The prefers-color-scheme scope is written.');
		$this->assertIsInt(actual: $themed, message: 'The chosen-dark-theme scope is written.');
		$this->assertGreaterThan(minimum: $root, actual: $media);
		$this->assertGreaterThan(minimum: $root, actual: $themed);
		$this->assertSame(expected: 2, actual: substr_count($css, '--color-primary: #ff8080 !important;'));
	}//end testABrandColourGetsItsDarkValueInBothDarkScopesBelowTheRoot()

	/**
	 * Saving with every token reset leaves the header and an empty `:root {}`,
	 * and the file stays on disk.
	 *
	 * @spec openspec/specs/custom-css-overrides/spec.md#scenario-no-custom-tokens-results-in-empty-overrides-block
	 *
	 * @return void
	 */
	public function testSavingWithEveryTokenResetLeavesAnEmptyRootAndKeepsTheFile(): void {
		$this->service->write(tokens: ['--color-primary' => '#c00000']);
		$this->service->write(tokens: []);

		$this->assertFileExists(filename: $this->file());
		$css = (string)file_get_contents($this->file());
		$this->assertStringStartsWith(prefix: OverridesCssBuilder::CSS_HEADER, string: $css);
		$this->assertSame(expected: [], actual: $this->rootLines(css: $css));
		$this->assertSame(expected: '', actual: trim(str_replace(OverridesCssBuilder::CSS_HEADER, '', preg_replace('/:root\s*\{\s*\}/', '', $css))));
		$this->assertSame(expected: [], actual: $this->service->read());
	}//end testSavingWithEveryTokenResetLeavesAnEmptyRootAndKeepsTheFile()

	/**
	 * A read gives back exactly the tokens declared in the file, not the
	 * active set's values or other defaults.
	 *
	 * @spec openspec/specs/custom-css-overrides/spec.md#scenario-read-current-overrides
	 *
	 * @return void
	 */
	public function testAReadGivesOnlyWhatTheFileDeclares(): void {
		file_put_contents(
			$this->file(),
			OverridesCssBuilder::CSS_HEADER . "\n:root {\n  --color-primary: #224466 !important;\n}\n"
		);

		$this->assertSame(expected: ['--color-primary' => '#224466'], actual: $this->service->read());
	}//end testAReadGivesOnlyWhatTheFileDeclares()

	/**
	 * Deleting the file is a full reset: a read is empty again, the download
	 * is the empty block, and no app config value was involved.
	 *
	 * @spec openspec/specs/custom-css-overrides/spec.md#scenario-resetting-to-defaults-requires-only-file-deletion
	 *
	 * @return void
	 */
	public function testDeletingTheFileIsAFullReset(): void {
		$this->service->write(tokens: ['--color-primary' => '#c00000', '--color-error' => '#b30000']);
		$this->assertCount(expectedCount: 2, haystack: $this->service->read());

		unlink($this->file());

		$this->assertSame(expected: [], actual: $this->service->read());
		$this->assertSame(
			expected: OverridesCssBuilder::CSS_HEADER . PHP_EOL . ':root {}' . PHP_EOL,
			actual: $this->service->getRawContent()
		);
	}//end testDeletingTheFileIsAFullReset()

	/**
	 * With no customisation made, creating the file writes the header comment
	 * and an empty `:root` block: valid CSS that styles nothing.
	 *
	 * @spec openspec/specs/css-architecture/spec.md
	 *
	 * @return void
	 */
	public function testCreatingTheFileWithNoCustomisationWritesAnEmptyRoot(): void {
		$this->assertFileDoesNotExist(filename: $this->file());

		$this->service->ensureExists();

		$this->assertFileExists(filename: $this->file());
		$this->assertSame(
			expected: OverridesCssBuilder::CSS_HEADER . PHP_EOL . ':root {}' . PHP_EOL,
			actual: (string)file_get_contents($this->file())
		);
		$this->assertSame(expected: [], actual: $this->service->read());
	}//end testCreatingTheFileWithNoCustomisationWritesAnEmptyRoot()
}//end class
