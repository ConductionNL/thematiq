<?php

/**
 * Guards against third-party code from vendor/ reaching the Nextcloud process.
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V.
 *
 * @spec openspec/specs/vendor-isolation/spec.md
 */

declare(strict_types=1);

namespace OCA\Thematiq\Tests\Unit\AppInfo;

use OCA\Thematiq\AppInfo\OwnClassAutoloader;
use PHPUnit\Framework\TestCase;
use RecursiveDirectoryIterator;
use RecursiveIteratorIterator;

/**
 * vendor/ is development tooling only; nothing at runtime may load it.
 *
 * Enabling Mail next to thematiq fatalled on "Cannot redeclare function
 * Amp\delay()": thematiq included its vendor/autoload.php, whose amphp/amp
 * (pulled in by vimeo/psalm) declares global functions. These tests fail if
 * that path comes back in any form.
 */
class VendorIsolationTest extends TestCase {

	/**
	 * No runtime file includes or requires anything under vendor/.
	 *
	 * @return void
	 */
	public function testNoRuntimeFileIncludesVendor(): void {
		$root = dirname(__DIR__, 3);
		$offenders = [];
		foreach (['lib', 'appinfo'] as $dir) {
			$files = new RecursiveIteratorIterator(new RecursiveDirectoryIterator($root . '/' . $dir));
			foreach ($files as $file) {
				if ($file->isFile() === false || $file->getExtension() !== 'php') {
					continue;
				}

				$code = $this->codeWithoutComments(source: (string)file_get_contents($file->getPathname()));
				if (preg_match('/\b(?:include|require)(?:_once)?\b[^;]*vendor\//i', $code) === 1) {
					$offenders[] = substr($file->getPathname(), strlen($root) + 1);
				}
			}
		}

		$this->assertSame(
			expected: [],
			actual: $offenders,
			message: 'These files load code from vendor/; vendor/ is dev tooling and its globals clash with other apps (Mail: Amp\\delay()).'
		);
	}//end testNoRuntimeFileIncludesVendor()

	/**
	 * composer.json has no runtime package that would need loading.
	 *
	 * A runtime dependency must be scoped under an app prefix (php-scoper)
	 * before it is loaded; adding one unscoped is exactly the clash above.
	 *
	 * @return void
	 */
	public function testComposerHasNoUnscopedRuntimeDependency(): void {
		$composer = json_decode(
			(string)file_get_contents(dirname(__DIR__, 3) . '/composer.json'),
			true,
			512,
			JSON_THROW_ON_ERROR
		);
		$packages = array_filter(
			array_keys($composer['require'] ?? []),
			static fn (string $name): bool => $name !== 'php' && str_starts_with($name, 'ext-') === false
		);

		$this->assertSame(
			expected: [],
			actual: array_values($packages),
			message: 'Runtime composer packages must be scoped under an OCA\\Thematiq\\Vendor prefix before they are loaded.'
		);
	}//end testComposerHasNoUnscopedRuntimeDependency()

	/**
	 * The loader answers only for the app's own prefix.
	 *
	 * @return void
	 */
	public function testLoaderMapsOnlyTheAppPrefix(): void {
		$this->assertSame(
			expected: '/app/lib/Service/Foo.php',
			actual: OwnClassAutoloader::classFile(libDir: '/app/lib', class: 'OCA\\Thematiq\\Service\\Foo')
		);
		$this->assertNull(actual: OwnClassAutoloader::classFile(libDir: '/app/lib', class: 'Amp\\Future'));
		$this->assertNull(actual: OwnClassAutoloader::classFile(libDir: '/app/lib', class: 'OCA\\ThematiqOther\\Foo'));
		$this->assertNull(actual: OwnClassAutoloader::classFile(libDir: '/app/lib', class: 'OCA\\Thematiq\\..\\x'));
	}//end testLoaderMapsOnlyTheAppPrefix()

	/**
	 * Registering is refused for a lib/ that is not there, and done once per lib/ however often it is asked.
	 *
	 * @return void
	 */
	public function testRegisteringIsOncePerLibDirectory(): void {
		$this->assertFalse(condition: (new OwnClassAutoloader(libDir: sys_get_temp_dir() . '/thematiq-no-lib-' . uniqid()))->register());

		$libDir = dirname(__DIR__, 3) . '/lib/';
		$this->assertTrue(condition: (new OwnClassAutoloader(libDir: $libDir))->register());
		$count = count(spl_autoload_functions());

		$this->assertTrue(condition: (new OwnClassAutoloader(libDir: $libDir))->register());
		$this->assertTrue(condition: (new OwnClassAutoloader(libDir: rtrim($libDir, '/')))->register());
		$this->assertCount(expectedCount: $count, haystack: spl_autoload_functions());
	}//end testRegisteringIsOncePerLibDirectory()

	/**
	 * A registered loader includes a class of the app from the library directory, and ignores other prefixes.
	 *
	 * @return void
	 */
	public function testARegisteredLoaderIncludesTheAppsOwnClass(): void {
		$libDir = sys_get_temp_dir() . '/thematiq-lib-' . uniqid();
		mkdir($libDir . '/Probe', 0777, true);
		file_put_contents(
			$libDir . '/Probe/LoadedByTheOwnLoader.php',
			"<?php\nnamespace OCA\\Thematiq\\Probe;\nclass LoadedByTheOwnLoader {}\n"
		);
		try {
			$this->assertTrue(condition: (new OwnClassAutoloader(libDir: $libDir))->register());

			$this->assertTrue(condition: class_exists('OCA\\Thematiq\\Probe\\LoadedByTheOwnLoader'));
			$this->assertFalse(condition: class_exists('Other\\Vendor\\NotOurs'));
		} finally {
			unlink($libDir . '/Probe/LoadedByTheOwnLoader.php');
			rmdir($libDir . '/Probe');
			rmdir($libDir);
		}
	}//end testARegisteredLoaderIncludesTheAppsOwnClass()

	/**
	 * The PHP source with every comment token removed.
	 *
	 * @param string $source PHP source code.
	 *
	 * @return string The code tokens only.
	 */
	private function codeWithoutComments(string $source): string {
		$code = '';
		foreach (token_get_all($source) as $token) {
			if (is_array($token) === true) {
				if ($token[0] === T_COMMENT || $token[0] === T_DOC_COMMENT) {
					continue;
				}

				$code .= $token[1];
				continue;
			}

			$code .= $token;
		}

		return $code;
	}//end codeWithoutComments()
}//end class
