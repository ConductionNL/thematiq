<?php

/**
 * Unit tests for the runtime file names refusing a trailing line break.
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V.
 *
 * @spec openspec/specs/runtime-file-storage/spec.md
 */

declare(strict_types=1);

namespace OCA\Thematiq\Tests\Unit\Service\RuntimeFile;

use OCA\Thematiq\Service\RuntimeFile\RuntimeFileNames;
use PHPUnit\Framework\Attributes\CoversClass;
use PHPUnit\Framework\Attributes\DataProvider;
use PHPUnit\Framework\TestCase;

/**
 * PHP's `$` also matches before a final newline, so every pattern ends with the `D` modifier.
 */
#[CoversClass(RuntimeFileNames::class)]
class RuntimeFileNamesLineBreakTest extends TestCase {

	/**
	 * One allowed name of every pattern family.
	 *
	 * @return array<string, array<int, string>> The names.
	 */
	public static function allowedNames(): array {
		return [
			'overrides' => ['css/custom-overrides.css'],
			'overrides of a set' => ['css/custom-overrides-example.css'],
			'custom css' => ['css/custom-css.css'],
			'token set' => ['css/tokens/example.css'],
			'dark variant' => ['css/tokens/dark/example.css'],
			'dark values from a file' => ['css/tokens/dark-pins/example.css'],
			'logo' => ['img/logos/example.svg'],
			'background' => ['img/backgrounds/example.webp'],
		];
	}//end allowedNames()

	/**
	 * Every currently allowed name still passes.
	 *
	 * @param string $name The allowed name.
	 *
	 * @return void
	 */
	#[DataProvider('allowedNames')]
	public function testAnAllowedNameStillPasses(string $name): void {
		self::assertTrue((new RuntimeFileNames())->isAllowed(name: $name));
	}//end testAnAllowedNameStillPasses()

	/**
	 * A name that ends in a line break is refused, for every pattern family.
	 *
	 * @param string $name The allowed name.
	 *
	 * @return void
	 */
	#[DataProvider('allowedNames')]
	public function testAFinalLineBreakIsRefused(string $name): void {
		$names = new RuntimeFileNames();

		self::assertFalse($names->isAllowed(name: $name . "\n"));
		self::assertFalse($names->isAllowed(name: $name . "\r\n"));
	}//end testAFinalLineBreakIsRefused()
}//end class
