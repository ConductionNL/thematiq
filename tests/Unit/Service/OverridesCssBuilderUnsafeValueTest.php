<?php

/**
 * OverridesCssBuilder::isUnsafeValue names the values that would break out of a CSS block.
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
 * @spec openspec/specs/custom-css-overrides/spec.md
 */

declare(strict_types=1);

namespace OCA\Thematiq\Tests\Unit\Service;

use OCA\Thematiq\Service\OverridesCssBuilder;
use OCA\Thematiq\Service\TokenRegistry;
use PHPUnit\Framework\Attributes\CoversClass;
use PHPUnit\Framework\Attributes\DataProvider;
use PHPUnit\Framework\Attributes\UsesClass;
use PHPUnit\Framework\TestCase;

/**
 * Braces, semicolons and comment delimiters make a value unsafe; ordinary values do not.
 */
#[CoversClass(OverridesCssBuilder::class)]
#[UsesClass(TokenRegistry::class)]
final class OverridesCssBuilderUnsafeValueTest extends TestCase {

	/**
	 * Values the writer must drop.
	 *
	 * @return array<string, array<int, string>>
	 */
	public static function unsafeValues(): array {
		return [
			'closing brace' => ['red; } body { display: none'],
			'opening brace' => ['{'],
			'semicolon' => ['#fff; color: red'],
			'comment opener' => ['/* open'],
			'comment closer' => ['close */'],
		];
	}//end unsafeValues()

	/**
	 * Values the writer keeps.
	 *
	 * @return array<string, array<int, string>>
	 */
	public static function safeValues(): array {
		return [
			'hex colour' => ['#154273'],
			'function' => ['rgba(0, 0, 0, 0.5)'],
			'length' => ['4px'],
			'single slash' => ['16px/1.5 Arial'],
			'empty' => [''],
		];
	}//end safeValues()

	/**
	 * A value that could end its declaration or block, or open a comment, is unsafe.
	 *
	 * @param string $value The token value.
	 *
	 * @return void
	 */
	#[DataProvider('unsafeValues')]
	public function testBlockBreakingValuesAreUnsafe(string $value): void {
		$this->assertTrue(condition: OverridesCssBuilder::isUnsafeValue(value: $value));
	}//end testBlockBreakingValuesAreUnsafe()

	/**
	 * Ordinary CSS values are safe.
	 *
	 * @param string $value The token value.
	 *
	 * @return void
	 */
	#[DataProvider('safeValues')]
	public function testOrdinaryValuesAreSafe(string $value): void {
		$this->assertFalse(condition: OverridesCssBuilder::isUnsafeValue(value: $value));
	}//end testOrdinaryValuesAreSafe()

	/**
	 * Each unsafe value is skipped, the safe one is written.
	 *
	 * @return void
	 */
	public function testAnUnsafeValueIsSkipped(): void {
		$lines = OverridesCssBuilder::declarationLines(
			tokens: [
				'--nldesign-color-primary' => 'red; } body { display: none',
				'--nldesign-color-text' => '#111111',
				'--nldesign-color-background' => '#fff /* x */',
				'--nldesign-color-primary-text' => '{',
			],
			important: false
		);

		$this->assertCount(expectedCount: 1, haystack: $lines);
		$this->assertStringContainsString(needle: '--nldesign-color-text: #111111;', haystack: implode("\n", $lines));
		$this->assertStringNotContainsString(needle: 'display', haystack: implode("\n", $lines));
	}//end testAnUnsafeValueIsSkipped()
}//end class
