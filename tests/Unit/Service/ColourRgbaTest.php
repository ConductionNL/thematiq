<?php

/**
 * Unit tests for ColourRgba, the reader of the colour literals the contrast checks measure.
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V.
 *
 * @spec openspec/specs/token-set-contrast-audit/spec.md#requirement-translucent-colours-are-measured-as-they-render
 */

declare(strict_types=1);

namespace OCA\Thematiq\Tests\Unit\Service;

use OCA\Thematiq\Service\ColourRgba;
use PHPUnit\Framework\Attributes\DataProvider;
use PHPUnit\Framework\TestCase;

/**
 * Every supported notation reads as red, green, blue and alpha; anything else reads as null.
 */
class ColourRgbaTest extends TestCase {

	/**
	 * Colour literals and what they read as.
	 *
	 * @return array<string, array{0: string, 1: array{0: int, 1: int, 2: int, 3: float}}>
	 */
	public static function parsedProvider(): array {
		return [
			'six digit hex'                 => ['#ff8000', [255, 128, 0, 1.0]],
			'three digit hex doubles'       => ['#f80', [255, 136, 0, 1.0]],
			'four digit hex has alpha'      => ['#f808', [255, 136, 0, 0.533]],
			'eight digit hex has alpha'     => ['#ff800080', [255, 128, 0, 0.502]],
			'upper case hex'                => ['#FFFFFF', [255, 255, 255, 1.0]],
			'surrounding space is trimmed'  => ['  #000  ', [0, 0, 0, 1.0]],
			'rgb function'                  => ['rgb(10, 20, 30)', [10, 20, 30, 1.0]],
			'rgb function without spaces'   => ['rgb(10,20,30)', [10, 20, 30, 1.0]],
			'rgba with number alpha'        => ['rgba(10, 20, 30, 0.25)', [10, 20, 30, 0.25]],
			'rgba with percentage alpha'    => ['rgba(10, 20, 30, 50%)', [10, 20, 30, 0.5]],
			'alpha above one is clamped'    => ['rgba(1, 2, 3, 7)', [1, 2, 3, 1.0]],
			'percentage above 100 clamps'   => ['rgba(1, 2, 3, 250%)', [1, 2, 3, 1.0]],
			'channels above 255 are capped' => ['rgb(300, 999, 256)', [255, 255, 255, 1.0]],
			'alpha rounds to 3 decimals'    => ['rgba(0, 0, 0, 0.12345)', [0, 0, 0, 0.123]],
		];
	}//end parsedProvider()

	/**
	 * A supported literal reads as its channels.
	 *
	 * @param string $value    The literal.
	 * @param array  $expected The channels it reads as.
	 *
	 * @return void
	 */
	#[DataProvider('parsedProvider')]
	public function testParsesSupportedNotations(string $value, array $expected): void {
		$this->assertEqualsWithDelta($expected, (new ColourRgba())->parse(value: $value), 0.0005);
	}//end testParsesSupportedNotations()

	/**
	 * Literals the checks cannot measure.
	 *
	 * @return array<string, array{0: string}>
	 */
	public static function unreadableProvider(): array {
		return [
			'empty'               => [''],
			'colour name'         => ['red'],
			'hex without hash'    => ['ff8000'],
			'five digit hex'      => ['#ff800'],
			'seven digit hex'     => ['#ff80000'],
			'non hex digits'      => ['#gg0000'],
			'hsl function'        => ['hsl(10, 20%, 30%)'],
			'two channel rgb'     => ['rgb(10, 20)'],
			'var reference'       => ['var(--color-primary)'],
		];
	}//end unreadableProvider()

	/**
	 * An unsupported literal reads as null.
	 *
	 * @param string $value The literal.
	 *
	 * @return void
	 */
	#[DataProvider('unreadableProvider')]
	public function testUnreadableLiteralIsNull(string $value): void {
		$this->assertNull((new ColourRgba())->parse(value: $value));
	}//end testUnreadableLiteralIsNull()
}//end class
