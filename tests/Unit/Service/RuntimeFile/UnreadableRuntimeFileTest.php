<?php

/**
 * Unit tests for reading a file that exists but cannot be read.
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V.
 *
 * @spec openspec/specs/runtime-file-storage/spec.md
 */

declare(strict_types=1);

namespace OCA\Thematiq\Tests\Unit\Service\RuntimeFile;

use OCA\Thematiq\Service\DecodedJsonFile;
use OCA\Thematiq\Service\RuntimeFile\AppFilePath;
use OCA\Thematiq\Service\RuntimeFile\LocalFile;
use OCA\Thematiq\Service\RuntimeFile\RuntimeFileLocator;
use OCA\Thematiq\Service\RuntimeFile\RuntimeFileNames;
use OCA\Thematiq\Service\RuntimeFile\RuntimeFileStore;
use OCP\App\IAppManager;
use OCP\ITempManager;
use OCP\IURLGenerator;
use PHPUnit\Framework\Attributes\CoversClass;
use PHPUnit\Framework\Attributes\UsesClass;
use PHPUnit\Framework\TestCase;

/**
 * A file that is there but unreadable reads as nothing, never as a failure.
 *
 * The file is made unreadable with chmod, which root ignores: run as a normal user.
 */
#[CoversClass(LocalFile::class)]
#[CoversClass(RuntimeFileLocator::class)]
#[UsesClass(DecodedJsonFile::class)]
#[UsesClass(AppFilePath::class)]
#[UsesClass(RuntimeFileNames::class)]
class UnreadableRuntimeFileTest extends TestCase {

	/**
	 * The temp app directory.
	 *
	 * @var string
	 */
	private string $appDir;

	/**
	 * The unreadable stylesheet in it.
	 *
	 * @var string
	 */
	private string $file;

	/**
	 * Create an app directory holding one unreadable shipped stylesheet.
	 *
	 * @return void
	 */
	protected function setUp(): void {
		parent::setUp();
		$this->appDir = sys_get_temp_dir() . '/thematiq-unreadable-' . bin2hex(random_bytes(4));
		mkdir($this->appDir . '/css/tokens', 0777, true);
		$this->file = $this->appDir . '/css/tokens/rijkshuisstijl.css';
		file_put_contents($this->file, ':root { --a: #fff; }');
		chmod($this->file, 0000);
		if (is_readable($this->file) === true) {
			$this->markTestSkipped('Running as a user that reads any file (root).');
		}
	}//end setUp()

	/**
	 * Remove the temp app directory.
	 *
	 * @return void
	 */
	protected function tearDown(): void {
		chmod($this->file, 0600);
		unlink($this->file);
		rmdir($this->appDir . '/css/tokens');
		rmdir($this->appDir . '/css');
		rmdir($this->appDir);
		parent::tearDown();
	}//end tearDown()

	/**
	 * Call a reader with PHP's read warning silenced, as the server's log would take it.
	 *
	 * @param callable $read The read.
	 *
	 * @return string|null What it read.
	 */
	private function quietly(callable $read): ?string {
		set_error_handler(static fn (): bool => true);
		try {
			return $read();
		} finally {
			restore_error_handler();
		}
	}//end quietly()

	/**
	 * A local file that exists but cannot be read has no contents.
	 *
	 * @return void
	 */
	public function testALocalFileThatCannotBeReadHasNoContents(): void {
		$this->assertTrue(condition: is_file($this->file));
		$this->assertNull(actual: $this->quietly(read: fn () => (new LocalFile())->contents(path: $this->file)));
	}//end testALocalFileThatCannotBeReadHasNoContents()

	/**
	 * The locator reads a shipped file the release cannot read as null, without asking the store for it.
	 *
	 * @return void
	 */
	public function testTheLocatorReadsAnUnreadableShippedFileAsNull(): void {
		$appManager = $this->createMock(originalClassName: IAppManager::class);
		$appManager->method('getAppPath')->willReturn($this->appDir . '/');
		$store = $this->createMock(originalClassName: RuntimeFileStore::class);
		$store->method('exists')->willReturn(false);
		$store->expects($this->never())->method('read');
		$locator = new RuntimeFileLocator(
			appManager: $appManager,
			store: $store,
			urlGenerator: $this->createMock(originalClassName: IURLGenerator::class),
			tempManager: $this->createMock(originalClassName: ITempManager::class)
		);

		$this->assertTrue(condition: $locator->isShipped(name: 'css/tokens/rijkshuisstijl.css'));
		$this->assertNull(actual: $this->quietly(read: fn () => $locator->read(name: 'css/tokens/rijkshuisstijl.css')));
	}//end testTheLocatorReadsAnUnreadableShippedFileAsNull()
}//end class
