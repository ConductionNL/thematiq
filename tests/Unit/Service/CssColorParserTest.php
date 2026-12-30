<?php

/**
 * Unit tests for CssColorParser: a CSS colour value to its colour space,
 * components and alpha.
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V.
 *
 * @spec openspec/specs/colour-notation-kept/spec.md
 */

declare(strict_types=1);

namespace OCA\Thematiq\Tests\Unit\Service;

use OCA\Thematiq\Service\CssColorParser;
use PHPUnit\Framework\Attributes\DataProvider;
use PHPUnit\Framework\TestCase;

/**
 * A value parses to the space, components and alpha CSS gives it, or to null.
 */
class CssColorParserTest extends TestCase {

	/**
	 * Values with the space, components and alpha they parse to.
	 *
	 * @return array<string, array{0: string, 1: string, 2: array<int, float>, 3: float|null}>
	 */
	public static function colours(): array {
		return [
			'transparent'               => ['transparent', 'srgb', [0.0, 0.0, 0.0], 0.0],
			'a named colour'            => [' Tomato ', 'srgb', [1.0, (99 / 255), (71 / 255)], null],
			'three digit hex'           => ['#f00', 'srgb', [1.0, 0.0, 0.0], null],
			'four digit hex with alpha' => ['#f008', 'srgb', [1.0, 0.0, 0.0], (136 / 255)],
			'eight digit hex'           => ['#ff000080', 'srgb', [1.0, 0.0, 0.0], (128 / 255)],
			'rgb with commas'           => ['rgb(255, 0, 51)', 'srgb', [1.0, 0.0, 0.2], null],
			'rgb with slash alpha'      => ['rgb(255 0 51 / 50%)', 'srgb', [1.0, 0.0, 0.2], 0.5],
			'rgba with a fourth part'   => ['rgba(51,102,153,0.4)', 'srgb', [0.2, 0.4, 0.6], 0.4],
			'rgb percentages'           => ['rgb(100%,0%,50%)', 'srgb', [1.0, 0.0, 0.5], null],
			'hsl is given as srgb'      => ['hsl(120 100% 50%)', 'srgb', [0.0, 1.0, 0.0], null],
			'color() srgb'              => ['color(srgb 1 0.5 0)', 'srgb', [1.0, 0.5, 0.0], null],
			'color() percent and alpha' => ['color(srgb 100% 0% 50% / 0.3)', 'srgb', [1.0, 0.0, 0.5], 0.3],
			'oklab percent'             => ['oklab(100% 0 0)', 'oklab', [1.0, 0.0, 0.0], null],
			'oklch none is zero'        => ['oklch(none 0 0)', 'oklch', [0.0, 0.0, 0.0], null],
			'lab keeps its scale'       => ['lab(50% 0 0)', 'lab', [50.0, 0.0, 0.0], null],
			'alpha above one is clamped' => ['rgb(255 0 0 / 150%)', 'srgb', [1.0, 0.0, 0.0], 1.0],
			'alpha below zero is clamped' => ['rgb(255 0 0 / -1)', 'srgb', [1.0, 0.0, 0.0], 0.0],
		];
	}//end colours()

	/**
	 * A valid value gives its space, components and alpha.
	 *
	 * @param string            $value      The CSS value.
	 * @param string            $space      The expected space.
	 * @param array<int, float> $components The expected components.
	 * @param float|null        $alpha      The expected alpha, null when none was written.
	 *
	 * @return void
	 */
	#[DataProvider('colours')]
	public function testAValueParsesToSpaceComponentsAndAlpha(string $value, string $space, array $components, float|null $alpha): void {
		$parsed = (new CssColorParser())->parse(value: $value);

		$this->assertNotNull($parsed);
		$this->assertSame($space, $parsed['space']);
		$this->assertEqualsWithDelta($components, $parsed['components'], 0.0001);
		if ($alpha === null) {
			$this->assertNull($parsed['alpha']);
			return;
		}

		$this->assertEqualsWithDelta($alpha, $parsed['alpha'], 0.0001);
	}//end testAValueParsesToSpaceComponentsAndAlpha()

	/**
	 * Values that are not a colour this parser reads.
	 *
	 * @return array<string, array{0: string}>
	 */
	public static function notColours(): array {
		return [
			'a word'                 => ['nonsense'],
			'two hex digits'         => ['#12'],
			'two rgb parts'          => ['rgb(1,2)'],
			'letters for numbers'    => ['rgb(a b c)'],
			'an unknown color space' => ['color(unknownspace 1 2 3)'],
			'empty'                  => [''],
		];
	}//end notColours()

	/**
	 * A value that is not a colour gives null.
	 *
	 * @param string $value The CSS value.
	 *
	 * @return void
	 */
	#[DataProvider('notColours')]
	public function testAValueThatIsNotAColourGivesNull(string $value): void {
		$this->assertNull((new CssColorParser())->parse(value: $value));
	}//end testAValueThatIsNotAColourGivesNull()
}//end class
