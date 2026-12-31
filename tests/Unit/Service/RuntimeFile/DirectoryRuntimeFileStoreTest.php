<?php

/**
 * DirectoryRuntimeFileStore keeps runtime files under one root.
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V.
 *
 * @category  Test
 * @package   OCA\Thematiq\Tests\Unit
 * @author    Conduction <info@conduction.nl>
 * @copyright 2026 Conduction B.V.
 * @license   EUPL-1.2 https://joinup.ec.europa.eu/collection/eupl/eupl-text-eupl-12
 * @link      https://github.com/ConductionNL/thematiq
 *
 * @spec openspec/specs/runtime-file-storage/spec.md
 */

declare(strict_types=1);

namespace OCA\Thematiq\Tests\Unit\Service\RuntimeFile;

use InvalidArgumentException;
use OCA\Thematiq\Service\RuntimeFile\DirectoryRuntimeFileStore;
use PHPUnit\Framework\TestCase;

/**
 * The directory store writes, reads, lists and deletes allowed names under a root.
 */
class DirectoryRuntimeFileStoreTest extends TestCase {

	private string $root = '';

	/**
	 * Create an empty temporary root.
	 *
	 * @return void
	 */
	protected function setUp(): void {
		$this->root = sys_get_temp_dir() . '/thematiq-drfs-' . bin2hex(random_bytes(6));
		mkdir($this->root, 0775, true);
	}//end setUp()

	/**
	 * Remove the temporary root.
	 *
	 * @return void
	 */
	protected function tearDown(): void {
		$files = new \RecursiveIteratorIterator(
			new \RecursiveDirectoryIterator($this->root, \FilesystemIterator::SKIP_DOTS),
			\RecursiveIteratorIterator::CHILD_FIRST
		);
		foreach ($files as $file) {
			$file->isDir() ? rmdir($file->getPathname()) : unlink($file->getPathname());
		}

		rmdir($this->root);
	}//end tearDown()

	/**
	 * A written file reads back, exists and is created with its parent directories.
	 *
	 * @return void
	 */
	public function testWriteThenReadAndExists(): void {
		$store = new DirectoryRuntimeFileStore(root: $this->root);

		$this->assertFalse($store->exists('css/tokens/example.css'));
		$this->assertNull($store->read('css/tokens/example.css'));

		$store->write('css/tokens/example.css', ':root{--a:1}');

		$this->assertTrue($store->exists('css/tokens/example.css'));
		$this->assertSame(':root{--a:1}', $store->read('css/tokens/example.css'));
		$this->assertFileExists($this->root . '/css/tokens/example.css');
	}//end testWriteThenReadAndExists()

	/**
	 * A name outside the allowed patterns is refused for every operation.
	 *
	 * @return void
	 */
	public function testRefusesNamesThatAreNotAllowed(): void {
		$store = new DirectoryRuntimeFileStore(root: $this->root);

		$this->expectException(InvalidArgumentException::class);
		$store->write('../escape.css', 'x');
	}//end testRefusesNamesThatAreNotAllowed()

	/**
	 * Deleting removes the file and deleting an absent file is not an error.
	 *
	 * @return void
	 */
	public function testDeleteRemovesAndToleratesAbsent(): void {
		$store = new DirectoryRuntimeFileStore(root: $this->root);
		$store->write('css/custom-css.css', 'a{}');

		$store->delete('css/custom-css.css');
		$store->delete('css/custom-css.css');

		$this->assertFalse($store->exists('css/custom-css.css'));
	}//end testDeleteRemovesAndToleratesAbsent()

	/**
	 * Listing returns the allowed files of one directory, sorted, and nothing else.
	 *
	 * @return void
	 */
	public function testListDirectoryIsSortedAndAllowedOnly(): void {
		$store = new DirectoryRuntimeFileStore(root: $this->root);
		$store->write('css/tokens/zeta.css', 'z');
		$store->write('css/tokens/alpha.css', 'a');
		file_put_contents($this->root . '/css/tokens/NotAllowed.txt', 'x');

		$this->assertSame(
			['css/tokens/alpha.css', 'css/tokens/zeta.css'],
			$store->listDirectory('/css/tokens/')
		);
		$this->assertSame([], $store->listDirectory('css/nothing'));
	}//end testListDirectoryIsSortedAndAllowedOnly()

	/**
	 * The revision is twelve hex characters that follow the content; absent is empty.
	 *
	 * @return void
	 */
	public function testRevisionFollowsContent(): void {
		$store = new DirectoryRuntimeFileStore(root: $this->root);
		$this->assertSame('', $store->revision('css/custom-css.css'));

		$store->write('css/custom-css.css', 'one');
		$first = $store->revision('css/custom-css.css');
		$store->write('css/custom-css.css', 'two');
		$second = $store->revision('css/custom-css.css');

		$this->assertSame(substr(sha1('one'), 0, 12), $first);
		$this->assertNotSame($first, $second);
	}//end testRevisionFollowsContent()

	/**
	 * A write replaces the file through a temporary file in the same directory:
	 * the new content is whole, and no temporary file is left behind.
	 *
	 * @spec openspec/specs/custom-css-overrides/spec.md#scenario-write-new-overrides
	 *
	 * @return void
	 */
	public function testAWriteReplacesTheFileAndLeavesNoTemporaryFile(): void {
		$store = new DirectoryRuntimeFileStore(root: $this->root);
		$store->write('css/custom-overrides.css', 'old');
		$store->write('css/custom-overrides.css', 'new');

		$this->assertSame(expected: 'new', actual: $store->read('css/custom-overrides.css'));
		$this->assertSame(expected: ['custom-overrides.css'], actual: array_values(array_diff(scandir($this->root . '/css'), ['.', '..'])));
	}//end testAWriteReplacesTheFileAndLeavesNoTemporaryFile()

	/**
	 * A write that cannot replace the target throws and leaves no temporary file.
	 *
	 * @spec openspec/specs/custom-css-overrides/spec.md#scenario-write-new-overrides
	 *
	 * @return void
	 */
	public function testAFailedReplaceThrowsAndLeavesNoTemporaryFile(): void {
		$store = new DirectoryRuntimeFileStore(root: $this->root);
		mkdir($this->root . '/css/custom-overrides.css', 0775, true);

		try {
			$store->write('css/custom-overrides.css', 'new');
			$this->fail(message: 'The write should have thrown.');
		} catch (\RuntimeException $e) {
			$this->assertStringContainsString(needle: 'Could not write', haystack: $e->getMessage());
		}

		$this->assertSame(expected: ['custom-overrides.css'], actual: array_values(array_diff(scandir($this->root . '/css'), ['.', '..'])));
	}//end testAFailedReplaceThrowsAndLeavesNoTemporaryFile()
}//end class
