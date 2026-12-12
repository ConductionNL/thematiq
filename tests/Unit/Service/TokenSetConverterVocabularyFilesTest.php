<?php

/**
 * TokenSetConverterService: the stylesheets the known vocabulary is read from.
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V.
 *
 * @spec openspec/specs/token-set-converter/spec.md
 */

declare(strict_types=1);

namespace OCA\Thematiq\Tests\Unit\Service;

use OCA\Thematiq\Service\TokenSetConverterService;
use PHPUnit\Framework\Attributes\CoversClass;
use PHPUnit\Framework\TestCase;
use ReflectionClass;

/**
 * The walk skips `tokens/` and the runtime files, and a directory it cannot list holds nothing.
 */
#[CoversClass(TokenSetConverterService::class)]
final class TokenSetConverterVocabularyFilesTest extends TestCase {

	/**
	 * The temporary css directory.
	 *
	 * @var string
	 */
	private string $dir;

	/**
	 * Build a css tree.
	 *
	 * @return void
	 */
	protected function setUp(): void {
		parent::setUp();
		$this->dir = sys_get_temp_dir() . '/thematiq-vocabfiles-' . bin2hex(random_bytes(4));
		foreach (['tokens', 'systems/a', 'locked'] as $sub) {
			mkdir($this->dir . '/' . $sub, 0777, true);
		}

		foreach (['base.css', 'custom-overrides.css', 'custom-css.css', 'notes.txt', 'tokens/set.css', 'systems/a/theme.css', 'locked/hidden.css'] as $file) {
			file_put_contents($this->dir . '/' . $file, ':root {}');
		}
	}//end setUp()

	/**
	 * Remove the tree.
	 *
	 * @return void
	 */
	protected function tearDown(): void {
		@chmod($this->dir . '/locked', 0755);
		exec('rm -rf ' . escapeshellarg($this->dir));
		parent::tearDown();
	}//end tearDown()

	/**
	 * The walk, as the vocabulary reads it.
	 *
	 * @return array<int, string> The paths, relative to the tree.
	 */
	private function files(): array {
		$class = new ReflectionClass(TokenSetConverterService::class);
		$service = $class->newInstanceWithoutConstructor();
		$paths = $class->getMethod('vocabularyFiles')->invoke($service, $this->dir);

		return array_map(fn (string $path): string => substr($path, strlen($this->dir) + 1), $paths);
	}//end files()

	/**
	 * A directory that cannot be listed contributes no stylesheet; the rest are still found.
	 *
	 * @return void
	 */
	public function testAnUnlistableDirectoryHoldsNoStylesheet(): void {
		$this->assertEqualsCanonicalizing(expected: ['base.css', 'locked/hidden.css', 'systems/a/theme.css'], actual: $this->files(), message: 'control');

		chmod($this->dir . '/locked', 0000);
		if (is_readable($this->dir . '/locked') === true) {
			chmod($this->dir . '/locked', 0755);
			$this->markTestSkipped(message: 'Running as a user that can list a 0000 directory (root); the failure cannot be produced.');
		}

		// scandir() warns before it returns false; the false return is what is under test.
		$files = @$this->files();

		$this->assertEqualsCanonicalizing(expected: ['base.css', 'systems/a/theme.css'], actual: $files);
	}//end testAnUnlistableDirectoryHoldsNoStylesheet()
}//end class
