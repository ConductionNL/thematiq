<?php

/**
 * Unit tests for CustomCssService, the freeform custom CSS file.
 *
 * Runs against a real runtime file store on a temporary directory and the
 * real validator, so a save and a load go through the same bytes the
 * stylesheet is served from.
 *
 * @category Tests
 * @package  OCA\Thematiq\Tests\Unit\Service
 *
 * @author    Conduction Development Team <dev@conduction.nl>
 * @copyright 2026 Conduction B.V.
 * @license   EUPL-1.2 https://joinup.ec.europa.eu/collection/eupl/eupl-text-eupl-12
 *
 * @link https://conduction.nl
 *
 * @spec openspec/specs/custom-css-freeform/spec.md
 */

declare(strict_types=1);

namespace OCA\Thematiq\Tests\Unit\Service;

use OCA\Thematiq\Service\CustomCssService;
use OCA\Thematiq\Service\CustomCssValidator;
use OCA\Thematiq\Service\RuntimeFile\DirectoryRuntimeFileStore;
use OCP\IAppConfig;
use PHPUnit\Framework\TestCase;
use RuntimeException;

/**
 * Tests for CustomCssService.
 */
class CustomCssServiceTest extends TestCase {

	/**
	 * The temporary app directory.
	 *
	 * @var string
	 */
	private string $appDir;

	/**
	 * The service under test.
	 *
	 * @var CustomCssService
	 */
	private CustomCssService $service;

	/**
	 * The app config mock.
	 *
	 * @var IAppConfig&\PHPUnit\Framework\MockObject\MockObject
	 */
	private $appConfig;

	/**
	 * Build the service over a fresh temporary app directory.
	 *
	 * @return void
	 */
	protected function setUp(): void {
		parent::setUp();
		$this->appDir = sys_get_temp_dir() . '/thematiq-custom-css-' . bin2hex(random_bytes(6));
		mkdir($this->appDir . '/css', 0777, true);

		$this->appConfig = $this->createMock(type: IAppConfig::class);
		$this->service = new CustomCssService(
			store: new DirectoryRuntimeFileStore(root: $this->appDir),
			appConfig: $this->appConfig,
			validator: new CustomCssValidator(),
		);
	}

	/**
	 * Remove the temporary app directory.
	 *
	 * @return void
	 */
	protected function tearDown(): void {
		chmod($this->appDir . '/css', 0777);
		if (is_file($this->file()) === true) {
			chmod($this->file(), 0666);
		}

		foreach (glob($this->appDir . '/css/*') as $file) {
			unlink($file);
		}

		rmdir($this->appDir . '/css');
		rmdir($this->appDir);
		parent::tearDown();
	}

	/**
	 * The stored file.
	 *
	 * @return string
	 */
	private function file(): string {
		return $this->appDir . '/css/custom-css.css';
	}

	/**
	 * The enabled flag is one app config value, not a database table.
	 *
	 * @return void
	 * @spec openspec/specs/custom-css-freeform/spec.md#scenario-feature-disabled-by-default-on-fresh-install
	 * @spec openspec/specs/custom-css-freeform/spec.md#scenario-enabled-flag-stored-via-appconfig-not-a-database-table
	 */
	public function testEnabledFlagLivesInAppConfig(): void {
		$this->appConfig->expects($this->once())
			->method('setValueString')
			->with('thematiq', CustomCssService::ENABLED_KEY, '1');
		$this->appConfig->method('getValueString')
			->with('thematiq', CustomCssService::ENABLED_KEY, '0')
			->willReturn('0');

		$this->service->setEnabled(enabled: true);

		$this->assertFalse(condition: $this->service->isEnabled(), message: 'off by default');
	}

	/**
	 * A fresh install has nothing stored and nothing to serve.
	 *
	 * @return void
	 */
	public function testMissingFileReadsAsEmpty(): void {
		$this->assertSame(expected: '', actual: $this->service->read());
		$this->assertFalse(condition: $this->service->hasContent());
	}

	/**
	 * What the administrator saves is what the editor shows again.
	 *
	 * @return void
	 * @spec openspec/specs/custom-css-freeform/spec.md#scenario-well-formed-submission-accepted
	 * @spec openspec/specs/custom-css-freeform/spec.md#scenario-write-new-custom-css
	 */
	public function testSavedCssReadsBackExactlyAsWritten(): void {
		$css = ".header {\n\tcolor: red;\n}";

		$this->assertSame(expected: [], actual: $this->service->write(css: $css));

		$this->assertSame(expected: $css, actual: $this->service->read());
		$this->assertStringStartsWith(prefix: CustomCssService::FILE_HEADER, string: (string)file_get_contents($this->file()));
	}

	/**
	 * Saving the loaded text again must not stack a second header.
	 *
	 * @return void
	 */
	public function testSavingTwiceKeepsOneHeader(): void {
		$this->service->write(css: 'a { color: red; }');
		$this->service->write(css: $this->service->read());

		$this->assertSame(expected: 1, actual: substr_count((string)file_get_contents($this->file()), CustomCssService::FILE_HEADER));
		$this->assertSame(expected: 'a { color: red; }', actual: $this->service->read());
	}

	/**
	 * A file that already stacked headers under the old read() heals on load.
	 *
	 * @return void
	 */
	public function testStackedHeadersFromEarlierSavesArePeeled(): void {
		$header = CustomCssService::FILE_HEADER;
		file_put_contents($this->file(), $header . $header . "a { color: red; }\n\n");

		$this->assertSame(expected: 'a { color: red; }', actual: $this->service->read());
	}

	/**
	 * Clearing the CSS leaves nothing to serve, so no stylesheet is emitted.
	 *
	 * @return void
	 */
	public function testSavingEmptyCssLeavesNothingToServe(): void {
		$this->service->write(css: 'a { color: red; }');
		$this->service->write(css: '');

		$this->assertSame(expected: '', actual: $this->service->read());
		$this->assertFalse(condition: $this->service->hasContent());
	}

	/**
	 * A file without the header (hand-edited) is returned untouched.
	 *
	 * @return void
	 */
	public function testFileWithoutHeaderIsReturnedAsIs(): void {
		file_put_contents($this->file(), "b { color: blue; }\n");

		$this->assertSame(expected: "b { color: blue; }\n", actual: $this->service->read());
	}

	/**
	 * A rejected submission writes nothing and leaves no temp file.
	 *
	 * @return void
	 * @spec openspec/specs/custom-css-freeform/spec.md#scenario-validation-failure-returns-a-structured-error-nothing-is-written
	 */
	public function testValidationFailureWritesNothing(): void {
		$this->service->write(css: 'a { color: red; }');
		$before = file_get_contents($this->file());

		$errors = $this->service->write(css: '@import url("https://evil.example/x.css");');

		$this->assertNotEmpty(actual: $errors);
		$this->assertSame(expected: $before, actual: file_get_contents($this->file()));
	}

	/**
	 * Each validation rule that refuses a save names what it refused and
	 * leaves the stored file exactly as it was.
	 *
	 * @spec openspec/specs/custom-css-freeform/spec.md
	 *
	 * @return void
	 * @spec openspec/specs/custom-css-freeform/spec.md#scenario-oversized-submission-rejected
	 * @spec openspec/specs/custom-css-freeform/spec.md#scenario-remote-import-directives-rejected
	 * @spec openspec/specs/custom-css-freeform/spec.md#scenario-unbalanced-braces-rejected
	 * @spec openspec/specs/custom-css-freeform/spec.md#scenario-reserved-variable-declared-at-root-is-rejected
	 */
	public function testEveryRejectionLeavesTheStoredFileUnchanged(): void {
		$this->service->write(css: 'a { color: red; }');
		$before = file_get_contents($this->file());

		$cases = [
			'limit' => str_repeat('a', (CustomCssValidator::MAX_BYTES + 1)),
			'@import' => '@import url("https://evil.example/x.css");',
			'@charset' => '@charset "utf-8";',
			'Unbalanced braces' => '.x { color: red;',
			'--color-main-background is reserved' => ':root { --color-main-background: #000000; }',
		];
		foreach ($cases as $named => $css) {
			$errors = $this->service->write(css: $css);

			$this->assertNotEmpty(actual: $errors, message: $named);
			$this->assertStringContainsString(needle: $named, haystack: implode(' ', $errors), message: $named);
			$this->assertSame(expected: $before, actual: file_get_contents($this->file()), message: $named);
		}
	}//end testEveryRejectionLeavesTheStoredFileUnchanged()

	/**
	 * An unwritable stored file fails loudly and keeps the old content.
	 *
	 * @return void
	 */
	public function testUnwritableFileThrowsAndKeepsTheOldContent(): void {
		$this->service->write(css: 'a { color: red; }');
		chmod($this->file(), 0444);
		if (is_writable($this->file()) === true) {
			$this->markTestSkipped(message: 'Running as a user that ignores directory permissions.');
		}

		// file_put_contents() warns before it returns false; the service turns
		// the false into the exception asserted here.
		set_error_handler(static fn (): bool => true, E_WARNING);
		try {
			$this->service->write(css: 'b { color: blue; }');
			$this->fail(message: 'Expected a RuntimeException.');
		} catch (RuntimeException $e) {
			$this->assertStringContainsString(needle: 'Could not write', haystack: $e->getMessage());
		} finally {
			restore_error_handler();
		}

		$this->assertSame(expected: 'a { color: red; }', actual: $this->service->read());
	}
}//end class
