<?php

/**
 * Unit tests for the branding package zip reader.
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V.
 */

declare(strict_types=1);

namespace OCA\Thematiq\Tests\Unit\Service;

use OCA\Thematiq\Service\PackageZip;
use PHPUnit\Framework\TestCase;
use RuntimeException;
use ZipArchive;

/**
 * Reads only package files, with or without a single wrapping folder.
 */
class PackageZipTest extends TestCase {

	/**
	 * Zip files made by a test, removed afterwards.
	 *
	 * @var string[]
	 */
	private array $made = [];

	/**
	 * Remove the temporary zips.
	 *
	 * @return void
	 */
	protected function tearDown(): void {
		foreach ($this->made as $path) {
			if (is_file($path) === true) {
				unlink($path);
			}
		}
	}//end tearDown()

	/**
	 * Write a zip holding the given entries.
	 *
	 * @param array<string,string> $entries Name to content.
	 *
	 * @return string The path.
	 */
	private function zip(array $entries): string {
		$path = sys_get_temp_dir() . '/thematiq-pkg-' . bin2hex(random_bytes(4)) . '.zip';
		$zip  = new ZipArchive();
		$zip->open($path, ZipArchive::CREATE);
		foreach ($entries as $name => $content) {
			$zip->addFromString($name, $content);
		}
		$zip->close();
		$this->made[] = $path;
		return $path;
	}//end zip()

	/**
	 * A flat package returns bundle, revision, fonts and tokens only.
	 *
	 * @return void
	 */
	public function testReadsPackageFilesAndSkipsTheRest(): void {
		$files = (new PackageZip())->read($this->zip([
			'bundle.json' => '{}',
			'REVISION' => 'r1',
			'fonts/a.woff2' => 'F',
			'tokens/t.json' => '{"t":1}',
			'fonts/sub/b.woff2' => 'no',
			'readme.txt' => 'no',
		]));
		self::assertSame(['bundle.json' => '{}', 'REVISION' => 'r1', 'fonts/a.woff2' => 'F', 'tokens/t.json' => '{"t":1}'], $files);
	}//end testReadsPackageFilesAndSkipsTheRest()

	/**
	 * A package inside one folder is read relative to that folder.
	 *
	 * @return void
	 */
	public function testReadsAWrappedPackage(): void {
		$files = (new PackageZip())->read($this->zip(['pkg/bundle.json' => '{}', 'pkg/tokens/t.json' => '1', 'other/bundle2.json' => 'x']));
		self::assertSame(['bundle.json' => '{}', 'tokens/t.json' => '1'], $files);
	}//end testReadsAWrappedPackage()

	/**
	 * A zip without a bundle is refused.
	 *
	 * @return void
	 */
	public function testRefusesAZipWithoutABundle(): void {
		$this->expectException(RuntimeException::class);
		$this->expectExceptionMessage('no bundle.json');
		(new PackageZip())->read($this->zip(['readme.txt' => 'x']));
	}//end testRefusesAZipWithoutABundle()

	/**
	 * A file that is not a zip is refused.
	 *
	 * @return void
	 */
	public function testRefusesANonZip(): void {
		$path = sys_get_temp_dir() . '/thematiq-notzip-' . bin2hex(random_bytes(4));
		file_put_contents($path, 'not a zip');
		$this->made[] = $path;
		$this->expectException(RuntimeException::class);
		$this->expectExceptionMessage('neither a directory nor a ZIP');
		(new PackageZip())->read($path);
	}//end testRefusesANonZip()

	/**
	 * A file over the per-file limit is refused.
	 *
	 * @return void
	 */
	public function testRefusesAnOversizedFile(): void {
		$this->expectException(RuntimeException::class);
		$this->expectExceptionMessage('larger than 4 MB');
		(new PackageZip())->read($this->zip(['bundle.json' => '{}', 'fonts/big.woff2' => str_repeat('a', (4 * 1024 * 1024) + 1)]));
	}//end testRefusesAnOversizedFile()
}//end class
