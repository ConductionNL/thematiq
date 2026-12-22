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
use OCA\Thematiq\Service\RuntimeFile\RuntimeFileStore;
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
	 * A release file's fingerprint is stable while the file is, changes when
	 * its content changes, and never needs the content read.
	 *
	 * @return void
	 */
	public function testAReleaseFileFingerprintFollowsTheFile(): void {
		$reader = new SetFileReader();
		$path = $this->appDir . '/css/tokens/utrecht.css';
		file_put_contents($path, ':root { --a: #000; }');

		$first = $reader->fingerprint(appPath: $this->appDir, name: 'css/tokens/utrecht.css', store: null);
		$this->assertSame(expected: $first, actual: $reader->fingerprint(appPath: $this->appDir, name: 'css/tokens/utrecht.css', store: null));

		file_put_contents($path, ':root { --a: #000; --b: #fff; }');
		$this->assertNotSame(expected: $first, actual: $reader->fingerprint(appPath: $this->appDir, name: 'css/tokens/utrecht.css', store: null));

		touch($path, (time() - 60));
		$settled = $reader->fingerprint(appPath: $this->appDir, name: 'css/tokens/utrecht.css', store: null);
		$this->assertStringStartsWith(prefix: 'file:' . filesize($path) . ':', string: $settled, message: 'a settled file is fingerprinted by its stat');

		file_put_contents($path, ':root { --a: #111; --b: #fff; }');
		$edited = $reader->fingerprint(appPath: $this->appDir, name: 'css/tokens/utrecht.css', store: null);
		$this->assertNotSame(expected: $settled, actual: $edited, message: 'a same-size edit is seen');

		$this->assertSame(expected: 'missing', actual: $reader->fingerprint(appPath: $this->appDir, name: 'css/tokens/none.css', store: null));
		$this->assertSame(expected: 'missing', actual: $reader->fingerprint(appPath: $this->appDir, name: '../outside.css', store: null));
	}//end testAReleaseFileFingerprintFollowsTheFile()

	/**
	 * An uploaded set lives in the store, so its fingerprint is its content's hash.
	 *
	 * @return void
	 */
	public function testAnUploadedFileFingerprintHashesTheStoredContent(): void {
		$store = $this->createMock(originalClassName: RuntimeFileStore::class);
		$store->method('read')->with('css/tokens/custom-acme.css')->willReturn(':root { --a: #000; }');

		$this->assertSame(
			expected: 'content:' . hash('xxh3', ':root { --a: #000; }'),
			actual: (new SetFileReader())->fingerprint(appPath: $this->appDir, name: 'css/tokens/custom-acme.css', store: $store)
		);
	}//end testAnUploadedFileFingerprintHashesTheStoredContent()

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
		$css = 'body[data-theme-dark] { --nldesign-color-primary: #fff;';

		$this->assertSame(expected: [], actual: (new SetFileReader())->darkDeclarations(css: $css));
	}//end testAnUnclosedDarkBlockDeclaresNothing()

	/**
	 * The explicit dark block is read, trimmed, and a repeated token keeps its last value.
	 *
	 * @return void
	 */
	public function testTheExplicitDarkBlockIsParsedAndTheLastRepeatWins(): void {
		$css = ':root { --a: #111; } body[data-theme-dark] { --a: #fff; --b-c : rgb(1, 2, 3) ; --a: #eee; } .x { --z: #000; }';

		$this->assertSame(
			expected: ['--a' => '#eee', '--b-c' => 'rgb(1, 2, 3)'],
			actual: (new SetFileReader())->darkDeclarations(css: $css)
		);
		$this->assertSame(expected: [], actual: (new SetFileReader())->darkDeclarations(css: ':root { --a: #111; }'));
		$this->assertSame(expected: [], actual: (new SetFileReader())->darkDeclarations(css: ''));
	}//end testTheExplicitDarkBlockIsParsedAndTheLastRepeatWins()
}//end class
