<?php

/**
 * Unit tests for ColourLiteralParser: CSS colour literals to RGBA channels,
 * the normalised spelling, and the HSL and RGB conversions.
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V.
 *
 * @spec openspec/specs/colour-notation-kept/spec.md
 */

declare(strict_types=1);

namespace OCA\Thematiq\Tests\Unit\Service;

use OCA\Thematiq\Service\ColourLiteralParser;
use PHPUnit\Framework\Attributes\DataProvider;
use PHPUnit\Framework\TestCase;

/**
 * A literal parses to its channels or to null; the output spelling is stable.
 */
class ColourLiteralParserTest extends TestCase {

	/**
	 * Literals and the RGBA they parse to.
	 *
	 * @return array<string, array{0: string, 1: array<int, int|float>}>
	 */
	public static function literals(): array {
		return [
			'three digit hex'         => ['#fff', [255, 255, 255, 1.0]],
			'six digit hex, padded'   => [' #1A2b3C ', [26, 43, 60, 1.0]],
			'four digit hex alpha'    => ['#f008', [255, 0, 0, (136 / 255)]],
			'eight digit hex alpha'   => ['#00ff0080', [0, 255, 0, (128 / 255)]],
			'a named colour'          => ['Navy', [0, 0, 128, 1.0]],
			'rgb with commas'         => ['rgb(10, 20, 30)', [10, 20, 30, 1.0]],
			'rgb with slash alpha'    => ['rgb(10 20 30 / 50%)', [10, 20, 30, 0.5]],
			'rgba with number alpha'  => ['rgba(10,20,30,0.25)', [10, 20, 30, 0.25]],
			'rgb percentages'         => ['rgb(100%, 0%, 50%)', [255, 0, 128, 1.0]],
			'channels are clamped'    => ['rgba(300, -5, 0, 2)', [255, 0, 0, 1.0]],
			'hsl green'               => ['hsl(120, 100%, 50%)', [0, 255, 0, 1.0]],
			'hsl in turns'            => ['hsl(0.5turn, 100%, 50%)', [0, 255, 255, 1.0]],
			'hsla with alpha'         => ['hsla(0, 100%, 50%, 0.4)', [255, 0, 0, 0.4]],
			'oklab black'             => ['oklab(0 0 0)', [0, 0, 0, 1.0]],
			'oklab white in percent'  => ['oklab(100% 0 0)', [255, 255, 255, 1.0]],
		];
	}//end literals()

	/**
	 * A valid literal gives its channels.
	 *
	 * @param string                  $literal  The literal.
	 * @param array<int, int|float>   $expected The RGBA.
	 *
	 * @return void
	 */
	#[DataProvider('literals')]
	public function testALiteralParsesToItsChannels(string $literal, array $expected): void {
		$parsed = (new ColourLiteralParser())->parse(value: $literal);

		$this->assertNotNull($parsed);
		$this->assertSame(array_slice($expected, 0, 3), array_slice($parsed, 0, 3));
		$this->assertEqualsWithDelta($expected[3], $parsed[3], 0.0001);
	}//end testALiteralParsesToItsChannels()

	/**
	 * Literals that are not a colour.
	 *
	 * @return array<string, array{0: string}>
	 */
	public static function notColours(): array {
		return [
			'a word'                 => ['notacolour'],
			'two hex digits'         => ['#12'],
			'five hex digits'        => ['#12345'],
			'two rgb arguments'      => ['rgb(1, 2)'],
			'five rgb arguments'     => ['rgb(1, 2, 3, 0.5, 9)'],
			'letters in rgb'         => ['rgb(a, b, c)'],
			'a bad alpha'            => ['rgb(1, 2, 3, x)'],
			'hsl saturation no %'    => ['hsl(120, 100, 50%)'],
			'an unknown function'    => ['lab(1 2 3)'],
			'oklab with two numbers' => ['oklab(1 0)'],
			'empty'                  => [''],
		];
	}//end notColours()

	/**
	 * A literal that is not a colour gives null, also when normalised.
	 *
	 * @param string $literal The literal.
	 *
	 * @return void
	 */
	#[DataProvider('notColours')]
	public function testAnInvalidLiteralGivesNull(string $literal): void {
		$parser = new ColourLiteralParser();

		$this->assertNull($parser->parse(value: $literal));
		$this->assertNull($parser->normalise(value: $literal));
	}//end testAnInvalidLiteralGivesNull()

	/**
	 * An opaque colour normalises to lower case hex.
	 *
	 * @return void
	 */
	public function testAnOpaqueColourNormalisesToHex(): void {
		$parser = new ColourLiteralParser();

		$this->assertSame('#ff0000', $parser->normalise(value: 'RED'));
		$this->assertSame('#112233', $parser->normalise(value: 'rgb(17 34 51)'));
		$this->assertSame('#ffffff', $parser->normalise(value: '#FFF'));
	}//end testAnOpaqueColourNormalisesToHex()

	/**
	 * A translucent colour normalises to rgba with the alpha trimmed of trailing zeros.
	 *
	 * @return void
	 */
	public function testATranslucentColourNormalisesToRgba(): void {
		$parser = new ColourLiteralParser();

		$this->assertSame('rgba(255, 0, 0, 0.5)', $parser->normalise(value: 'rgba(255,0,0,0.5)'));
		$this->assertSame('rgba(255, 0, 0, 0.25)', $parser->normalise(value: 'rgba(255,0,0,0.25)'));
		$this->assertSame('rgba(0, 0, 0, 0)', $parser->normalise(value: 'rgba(0,0,0,0)'));
	}//end testATranslucentColourNormalisesToRgba()

	/**
	 * Hex output is two lower case digits a channel and channels are clamped.
	 *
	 * @return void
	 */
	public function testToHexPadsAndClamps(): void {
		$parser = new ColourLiteralParser();

		$this->assertSame('#ff0080', $parser->toHex(rgb: [255, 0, 128]));
		$this->assertSame('#0a0b0c', $parser->toHex(rgb: [10, 11, 12]));
		$this->assertSame('#ff0010', $parser->toHex(rgb: [300, -1, 16]));
	}//end testToHexPadsAndClamps()

	/**
	 * The primaries and a grey convert to the expected hue, saturation and lightness.
	 *
	 * @return void
	 */
	public function testRgbToHslOfThePrimariesAndGrey(): void {
		$parser = new ColourLiteralParser();

		$this->assertEqualsWithDelta([0.0, 1.0, 0.5], $parser->rgbToHsl(rgb: [255, 0, 0]), 0.0001);
		$this->assertEqualsWithDelta([120.0, 1.0, 0.5], $parser->rgbToHsl(rgb: [0, 255, 0]), 0.0001);
		$this->assertEqualsWithDelta([240.0, 1.0, 0.5], $parser->rgbToHsl(rgb: [0, 0, 255]), 0.0001);
		$this->assertEqualsWithDelta([0.0, 0.0, (128 / 255)], $parser->rgbToHsl(rgb: [128, 128, 128]), 0.0001);
	}//end testRgbToHslOfThePrimariesAndGrey()

	/**
	 * A hue outside 0 to 360 wraps round.
	 *
	 * @return void
	 */
	public function testHslToRgbWrapsTheHue(): void {
		$parser = new ColourLiteralParser();

		$this->assertEqualsWithDelta([0.0, 255.0, 0.0], $parser->hslToRgb(hue: 480.0, saturation: 1.0, lightness: 0.5), 0.0001);
		$this->assertEqualsWithDelta([0.0, 255.0, 0.0], $parser->hslToRgb(hue: -240.0, saturation: 1.0, lightness: 0.5), 0.0001);
	}//end testHslToRgbWrapsTheHue()

	/**
	 * RGB to HSL and back gives the colour again.
	 *
	 * @return void
	 */
	public function testRgbToHslAndBackRoundTrips(): void {
		$parser = new ColourLiteralParser();

		foreach ([[12, 99, 200], [250, 128, 114], [3, 3, 3], [200, 200, 20]] as $rgb) {
			[$hue, $saturation, $lightness] = $parser->rgbToHsl(rgb: $rgb);

			$this->assertEqualsWithDelta($rgb, $parser->hslToRgb(hue: $hue, saturation: $saturation, lightness: $lightness), 0.001);
		}
	}//end testRgbToHslAndBackRoundTrips()
}//end class
