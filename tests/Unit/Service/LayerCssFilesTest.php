<?php

/**
 * Unit tests for LayerCssFiles.
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V.
 *
 * @spec openspec/specs/token-set-contrast-audit/spec.md
 */

declare(strict_types=1);

namespace OCA\Thematiq\Tests\Unit\Service;

use OCA\Thematiq\Service\LayerCssFiles;
use PHPUnit\Framework\Attributes\CoversClass;
use PHPUnit\Framework\TestCase;

/**
 * The layer stylesheets under a directory: none for a directory that is missing or cannot be listed.
 */
#[CoversClass(LayerCssFiles::class)]
class LayerCssFilesTest extends TestCase {

	/**
	 * The temp directory.
	 *
	 * @var string
	 */
	private string $dir;

	/**
	 * Create the temp directory.
	 *
	 * @return void
	 */
	protected function setUp(): void {
		parent::setUp();
		$this->dir = sys_get_temp_dir() . '/thematiq-layers-' . bin2hex(random_bytes(4));
		mkdir($this->dir . '/locked', 0777, true);
		mkdir($this->dir . '/tokens');
		mkdir($this->dir . '/open');
		file_put_contents($this->dir . '/open/b.css', '');
		file_put_contents($this->dir . '/a.css', '');
		file_put_contents($this->dir . '/custom-css.css', '');
		file_put_contents($this->dir . '/tokens/t.css', '');
		file_put_contents($this->dir . '/locked/hidden.css', '');
	}//end setUp()

	/**
	 * Remove the temp directory.
	 *
	 * @return void
	 */
	protected function tearDown(): void {
		chmod($this->dir . '/locked', 0777);
		exec('rm -rf ' . escapeshellarg($this->dir));
		parent::tearDown();
	}//end tearDown()

	/**
	 * A directory that does not exist holds no layer stylesheets.
	 *
	 * @return void
	 */
	public function testAMissingDirectoryHoldsNone(): void {
		$this->assertSame(expected: [], actual: (new LayerCssFiles())->under(directory: $this->dir . '/nowhere'));
	}//end testAMissingDirectoryHoldsNone()

	/**
	 * A subdirectory that cannot be listed adds nothing; the rest is still found, without tokens/ or runtime files.
	 *
	 * @return void
	 */
	public function testAnUnlistableSubdirectoryAddsNothing(): void {
		chmod($this->dir . '/locked', 0000);
		if (is_readable($this->dir . '/locked') === true) {
			$this->markTestSkipped('Running as a user that lists any directory (root).');
		}

		set_error_handler(static fn (): bool => true);
		try {
			$files = (new LayerCssFiles())->under(directory: $this->dir);
		} finally {
			restore_error_handler();
		}

		$this->assertSame(expected: [$this->dir . '/a.css', $this->dir . '/open/b.css'], actual: $files);
	}//end testAnUnlistableSubdirectoryAddsNothing()
}//end class
