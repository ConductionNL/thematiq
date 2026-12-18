<?php

/**
 * Unit tests for directory listings when glob() refuses the pattern.
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V.
 *
 * @spec openspec/specs/runtime-file-storage/spec.md
 */

declare(strict_types=1);

namespace OCA\Thematiq\Tests\Unit\Service\RuntimeFile;

use OCA\Thematiq\Service\RuntimeFile\DirectoryRuntimeFileStore;
use OCA\Thematiq\Service\RuntimeFile\RuntimeFileLocator;
use OCA\Thematiq\Service\RuntimeFile\RuntimeFileNames;
use OCA\Thematiq\Service\RuntimeFile\RuntimeFileStore;
use OCA\Thematiq\Service\RuntimeFile\SetFileReader;
use OCP\App\IAppManager;
use OCP\ITempManager;
use OCP\IURLGenerator;
use PHPUnit\Framework\Attributes\CoversClass;
use PHPUnit\Framework\Attributes\UsesClass;
use PHPUnit\Framework\TestCase;

/**
 * glob() answers false, not an empty list, for a pattern past the path length limit. Every
 * listing reads that as "nothing there" and still lists what the store holds.
 */
#[CoversClass(DirectoryRuntimeFileStore::class)]
#[CoversClass(RuntimeFileLocator::class)]
#[CoversClass(SetFileReader::class)]
#[UsesClass(RuntimeFileNames::class)]
class RefusedGlobTest extends TestCase {

	/**
	 * A directory name glob() refuses.
	 *
	 * @var string
	 */
	private string $tooLong;

	/**
	 * Set up each test.
	 *
	 * @return void
	 */
	protected function setUp(): void {
		parent::setUp();
		$this->tooLong = str_repeat('a', 5000);
		$this->assertFalse(condition: @glob('/' . $this->tooLong . '/*'), message: 'glob() must refuse this pattern.');
	}//end setUp()

	/**
	 * Run a listing with glob()'s warning silenced.
	 *
	 * @param callable $list The listing.
	 *
	 * @return array<int, string> What it listed.
	 */
	private function quietly(callable $list): array {
		set_error_handler(static fn (): bool => true);
		try {
			return $list();
		} finally {
			restore_error_handler();
		}
	}//end quietly()

	/**
	 * The directory store lists nothing.
	 *
	 * @return void
	 */
	public function testTheDirectoryStoreListsNothing(): void {
		$store = new DirectoryRuntimeFileStore(root: sys_get_temp_dir());

		$this->assertSame(expected: [], actual: $this->quietly(list: fn () => $store->listDirectory(directory: $this->tooLong)));
	}//end testTheDirectoryStoreListsNothing()

	/**
	 * The locator lists only what the store holds.
	 *
	 * @return void
	 */
	public function testTheLocatorListsOnlyTheStore(): void {
		$appManager = $this->createMock(originalClassName: IAppManager::class);
		$appManager->method('getAppPath')->willReturn(sys_get_temp_dir());
		$store = $this->createMock(originalClassName: RuntimeFileStore::class);
		$store->expects($this->once())->method('listDirectory')->with($this->tooLong)
			->willReturn([$this->tooLong . '/custom-b.css', $this->tooLong . '/custom-a.css']);
		$locator = new RuntimeFileLocator(
			appManager: $appManager,
			store: $store,
			urlGenerator: $this->createMock(originalClassName: IURLGenerator::class),
			tempManager: $this->createMock(originalClassName: ITempManager::class)
		);

		$this->assertSame(
			expected: [$this->tooLong . '/custom-a.css', $this->tooLong . '/custom-b.css'],
			actual: $this->quietly(list: fn () => $locator->listDirectory(directory: '/' . $this->tooLong . '/', suffix: '.css'))
		);
	}//end testTheLocatorListsOnlyTheStore()

	/**
	 * The set file reader lists only the store's base names, and nothing without a store.
	 *
	 * @return void
	 */
	public function testTheSetFileReaderListsOnlyTheStore(): void {
		$store = $this->createMock(originalClassName: RuntimeFileStore::class);
		$store->method('listDirectory')->willReturn(['css/tokens/custom-z.css', 'css/tokens/custom-y.css']);
		$reader = new SetFileReader();

		$this->assertSame(
			expected: ['custom-y.css', 'custom-z.css'],
			actual: $this->quietly(list: fn () => $reader->fileNames(appPath: '/', directory: $this->tooLong, store: $store))
		);
		$this->assertSame(
			expected: [],
			actual: $this->quietly(list: fn () => $reader->fileNames(appPath: '/', directory: $this->tooLong, store: null))
		);
	}//end testTheSetFileReaderListsOnlyTheStore()
}//end class
