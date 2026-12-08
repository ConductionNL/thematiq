<?php

/**
 * Unit tests for SetFileReader's refusals.
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V.
 *
 * @spec openspec/specs/runtime-file-storage/spec.md
 */

declare(strict_types=1);

namespace OCA\Thematiq\Tests\Unit\Service\RuntimeFile;

use OCA\Thematiq\Service\RuntimeFile\AppFilePath;
use OCA\Thematiq\Service\RuntimeFile\LocalFile;
use OCA\Thematiq\Service\RuntimeFile\SetFileReader;
use PHPUnit\Framework\Attributes\CoversClass;
use PHPUnit\Framework\Attributes\UsesClass;
use PHPUnit\Framework\TestCase;

/**
 * A name that escapes the app directory reads as nothing, and a dark file without a closed block
 * declares nothing.
 *
 * @spec openspec/specs/runtime-file-storage/spec.md
 */
#[CoversClass(SetFileReader::class)]
#[UsesClass(AppFilePath::class)]
#[UsesClass(LocalFile::class)]
class SetFileReaderTest extends TestCase {

	/**
	 * The temp app directory.
	 *
	 * @var string
	 */
	private string $appDir;

	/**
	 * Create the temp app directory.
	 *
	 * @return void
	 */
	protected function setUp(): void {
		parent::setUp();
		$this->appDir = sys_get_temp_dir() . '/thematiq-set-reader-' . uniqid();
		mkdir($this->appDir . '/css/tokens/dark', 0777, true);
	}//end setUp()

	/**
	 * Remove the temp app directory.
	 *
	 * @return void
	 */
	protected function tearDown(): void {
		exec('rm -rf ' . escapeshellarg($this->appDir));
		parent::tearDown();
	}//end tearDown()

	/**
	 * A name climbing out of the app directory is never read.
	 *
	 * @return void
	 */
	public function testANameOutsideTheAppIsNotRead(): void {
		file_put_contents($this->appDir . '/secret.css', 'x');

		$this->assertNull(actual: (new SetFileReader())->read(appPath: $this->appDir . '/css', name: '../secret.css', store: null));
		$this->assertSame(expected: 'x', actual: (new SetFileReader())->read(appPath: $this->appDir, name: 'secret.css', store: null));
	}//end testANameOutsideTheAppIsNotRead()

	/**
	 * A dark block that is never closed declares nothing.
	 *
	 * @return void
	 */
	public function testAnUnclosedDarkBlockDeclaresNothing(): void {
		file_put_contents($this->appDir . '/css/tokens/dark/acme.css', 'body[data-theme-dark] { --nldesign-color-primary: #fff;');

		$this->assertSame(expected: [], actual: (new SetFileReader())->darkDeclarations(appPath: $this->appDir, id: 'acme', store: null));
	}//end testAnUnclosedDarkBlockDeclaresNothing()
}//end class
