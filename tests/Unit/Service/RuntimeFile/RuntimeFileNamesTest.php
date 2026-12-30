<?php

/**
 * Unit tests for RuntimeFileNames, the closed set of names a runtime file may have.
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V.
 *
 * @spec openspec/specs/runtime-file-storage/spec.md
 */

declare(strict_types=1);

namespace OCA\Thematiq\Tests\Unit\Service\RuntimeFile;

use InvalidArgumentException;
use OCA\Thematiq\Service\RuntimeFile\RuntimeFileNames;
use PHPUnit\Framework\Attributes\DataProvider;
use PHPUnit\Framework\TestCase;

/**
 * Only the runtime file names pass, so a request cannot reach a file outside the set.
 */
class RuntimeFileNamesTest extends TestCase {

	/**
	 * Every kind of runtime file name is allowed.
	 *
	 * @param string $name The app-relative name.
	 *
	 * @return void
	 *
	 */
	#[DataProvider('allowedProvider')]
	public function testARuntimeFileNameIsAllowed(string $name): void {
		$this->assertTrue(condition: (new RuntimeFileNames())->isAllowed(name: $name), message: $name);
	}//end testARuntimeFileNameIsAllowed()

	/**
	 * The allowed names.
	 *
	 * @return array<string, array{0: string}>
	 */
	public static function allowedProvider(): array {
		return [
			'admin overrides'      => ['css/custom-overrides.css'],
			'overrides of one set' => ['css/custom-overrides-rijkshuisstijl.css'],
			'freeform custom css'  => ['css/custom-css.css'],
			'an uploaded set'      => ['css/tokens/custom-brand.css'],
			'its dark variant'     => ['css/tokens/dark/custom-brand.css'],
			'its dark pins'        => ['css/tokens/dark-pins/custom-brand.css'],
			'a logo'               => ['img/logos/brand-1.svg'],
			'a background'         => ['img/backgrounds/hero.webp'],
			'an icon as a logo'    => ['img/logos/favicon.ico'],
		];
	}//end allowedProvider()

	/**
	 * A name outside the set is refused.
	 *
	 * @param string $name The app-relative name.
	 *
	 * @return void
	 *
	 */
	#[DataProvider('refusedProvider')]
	public function testANameOutsideTheSetIsRefused(string $name): void {
		$this->assertFalse(condition: (new RuntimeFileNames())->isAllowed(name: $name), message: $name);
	}//end testANameOutsideTheSetIsRefused()

	/**
	 * The refused names.
	 *
	 * @return array<string, array{0: string}>
	 */
	public static function refusedProvider(): array {
		return [
			'empty'                      => [''],
			'a parent directory'         => ['css/../appinfo/info.xml'],
			'a traversal inside the id'  => ['css/tokens/../custom-css.css'],
			'an absolute path'           => ['/etc/passwd'],
			'another directory'          => ['lib/Service/Secret.php'],
			'a php file in the css dir'  => ['css/custom-css.php'],
			'an unknown image type'      => ['img/logos/x.exe'],
			'an uppercase id'            => ['css/tokens/Brand.css'],
			'an id starting with a dash' => ['css/tokens/-brand.css'],
			'an id with a dot'           => ['css/tokens/a.b.css'],
			'a nested directory'         => ['css/tokens/a/b.css'],
			'a prefix match only'        => ['xcss/custom-css.css'],
			'an id of 129 characters'    => ['css/tokens/' . str_repeat('a', 129) . '.css'],
			'an unknown image directory' => ['img/other/x.png'],
		];
	}//end refusedProvider()

	/**
	 * An id of the longest allowed length passes.
	 *
	 * @return void
	 */
	public function testAnIdOfTheLongestAllowedLengthPasses(): void {
		$name = 'css/tokens/' . str_repeat('a', 128) . '.css';

		$this->assertTrue(condition: (new RuntimeFileNames())->isAllowed(name: $name));
	}//end testAnIdOfTheLongestAllowedLengthPasses()

	/**
	 * A listing keeps only the allowed names, sorted.
	 *
	 * @return void
	 */
	public function testAListingKeepsTheAllowedNamesSorted(): void {
		$listing = ['css/tokens/b.css', 'lib/x.php', 'css/custom-css.css', 'css/tokens/a.css', '../x.css'];

		$this->assertSame(
			expected: ['css/custom-css.css', 'css/tokens/a.css', 'css/tokens/b.css'],
			actual: (new RuntimeFileNames())->allowedSorted(names: $listing)
		);
	}//end testAListingKeepsTheAllowedNamesSorted()

	/**
	 * An allowed name passes the assertion, and another name is refused with its name in the message.
	 *
	 * @return void
	 */
	public function testAssertAllowedRefusesAForeignName(): void {
		$names = new RuntimeFileNames();
		$names->assertAllowed(name: 'css/custom-css.css');

		$this->expectException(exception: InvalidArgumentException::class);
		$this->expectExceptionMessage(message: 'Not a runtime file name: ../secret');

		$names->assertAllowed(name: '../secret');
	}//end testAssertAllowedRefusesAForeignName()

	/**
	 * Each extension is served with its content type, and an unknown one as a byte stream.
	 *
	 * @return void
	 */
	public function testEachExtensionHasItsContentType(): void {
		$names = new RuntimeFileNames();

		$this->assertSame(expected: 'text/css', actual: $names->contentType(name: 'css/custom-css.css'));
		$this->assertSame(expected: 'image/svg+xml', actual: $names->contentType(name: 'img/logos/a.svg'));
		$this->assertSame(expected: 'image/png', actual: $names->contentType(name: 'img/logos/a.png'));
		$this->assertSame(expected: 'image/jpeg', actual: $names->contentType(name: 'img/logos/a.jpg'));
		$this->assertSame(expected: 'image/gif', actual: $names->contentType(name: 'img/logos/a.gif'));
		$this->assertSame(expected: 'image/webp', actual: $names->contentType(name: 'img/logos/a.webp'));
		$this->assertSame(expected: 'image/x-icon', actual: $names->contentType(name: 'img/logos/a.ico'));
		$this->assertSame(expected: 'image/png', actual: $names->contentType(name: 'img/logos/A.PNG'));
		$this->assertSame(expected: 'application/octet-stream', actual: $names->contentType(name: 'img/logos/a.bin'));
	}//end testEachExtensionHasItsContentType()

	/**
	 * A name splits into its directory and its file.
	 *
	 * @return void
	 */
	public function testANameSplitsIntoDirectoryAndFile(): void {
		$names = new RuntimeFileNames();

		$this->assertSame(expected: ['css/tokens/dark', 'example.css'], actual: $names->split(name: 'css/tokens/dark/example.css'));
		$this->assertSame(expected: ['css', 'custom-css.css'], actual: $names->split(name: 'css/custom-css.css'));
	}//end testANameSplitsIntoDirectoryAndFile()
}
