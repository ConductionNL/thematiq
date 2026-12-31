<?php

/**
 * Unit tests for DtcgColourSerializer: a DTCG colour value to the hex text a
 * token set stores, and back to the CSS text it was written as.
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V.
 *
 * @spec openspec/specs/custom-token-sets/spec.md
 */

declare(strict_types=1);

namespace OCA\Thematiq\Tests\Unit\Service;

use OCA\Thematiq\Service\ColorSpaceConverter;
use OCA\Thematiq\Service\DtcgColourSerializer;
use PHPUnit\Framework\Attributes\DataProvider;
use PHPUnit\Framework\TestCase;

/**
 * A colour serialises to hex with its alpha, or fails with a reason; gamut losses are reported.
 */
class DtcgColourSerializerTest extends TestCase {

	/**
	 * Build the serializer.
	 *
	 * @return DtcgColourSerializer
	 */
	private function serializer(): DtcgColourSerializer {
		return new DtcgColourSerializer(colorSpaces: new ColorSpaceConverter());
	}//end serializer()

	/**
	 * Values that serialise, and the hex they give.
	 *
	 * @return array<string, array{0: mixed, 1: string}>
	 */
	public static function serialisable(): array {
		return [
			'a string is trimmed'              => [' #ABC ', '#ABC'],
			'srgb components'                  => [['colorSpace' => 'srgb', 'components' => [1, 0, 0]], '#ff0000'],
			'srgb components with half alpha'  => [['colorSpace' => 'srgb', 'components' => [1, 0, 0], 'alpha' => 0.5], '#ff000080'],
			'the hex member wins in srgb'      => [['colorSpace' => 'srgb', 'components' => [0, 0, 0], 'hex' => '#00FF00'], '#00ff00'],
			'a hex member without a hash'      => [['colorSpace' => 'srgb', 'hex' => '112233', 'alpha' => 0], '#11223300'],
			'a number alpha above one'         => [['colorSpace' => 'srgb', 'components' => [1, 1, 1], 'alpha' => 2], '#ffffff'],
			'oklab black'                      => [['colorSpace' => 'oklab', 'components' => [0, 0, 0]], '#000000'],
		];
	}//end serialisable()

	/**
	 * A value in a known shape gives its hex.
	 *
	 * @param mixed  $value    The DTCG colour.
	 * @param string $expected The hex.
	 *
	 * @return void
	 */
	#[DataProvider('serialisable')]
	public function testAColourSerialisesToHex(mixed $value, string $expected): void {
		$this->assertSame(['ok' => true, 'value' => $expected], $this->serializer()->serializeColor(value: $value));
	}//end testAColourSerialisesToHex()

	/**
	 * Values that cannot be serialised, and the reason.
	 *
	 * @return array<string, array{0: mixed, 1: array<string, string>}>
	 */
	public static function refused(): array {
		return [
			'null'                  => [null, ['ok' => false, 'reason' => 'unsupported-value-shape']],
			'a number'              => [5, ['ok' => false, 'reason' => 'unsupported-value-shape']],
			'a bad hex member'      => [['colorSpace' => 'srgb', 'hex' => 'bad'], ['ok' => false, 'reason' => 'unsupported-value-shape']],
			'two components'        => [['colorSpace' => 'srgb', 'components' => [1, 0]], ['ok' => false, 'reason' => 'unsupported-value-shape']],
			'an unknown space'      => [['colorSpace' => 'weird', 'components' => [1, 2, 3]], ['ok' => false, 'reason' => 'unsupported-color-space', 'detail' => 'weird']],
		];
	}//end refused()

	/**
	 * A value in an unsupported shape fails with its reason.
	 *
	 * @param mixed                 $value    The DTCG colour.
	 * @param array<string, string> $expected The failure.
	 *
	 * @return void
	 */
	#[DataProvider('refused')]
	public function testAnUnsupportedValueFailsWithAReason(mixed $value, array $expected): void {
		$this->assertSame($expected, $this->serializer()->serializeColor(value: $value));
	}//end testAnUnsupportedValueFailsWithAReason()

	/**
	 * A colour outside the sRGB gamut is clipped and the report says so.
	 *
	 * @return void
	 */
	public function testAColourOutsideTheGamutIsClippedAndReported(): void {
		$value = ['colorSpace' => 'oklch', 'components' => [0.7, 0.4, 30]];

		$result = $this->serializer()->serializeColor(value: $value);

		$this->assertSame('#ff0000', $result['value']);
		$this->assertSame(['reason' => 'out-of-gamut-clipped', 'original' => $value], $result['adapted']);
	}//end testAColourOutsideTheGamutIsClippedAndReported()

	/**
	 * Outside the gamut the document's own hex fallback is used.
	 *
	 * @return void
	 */
	public function testAColourOutsideTheGamutUsesItsHexFallback(): void {
		$value = ['colorSpace' => 'oklch', 'components' => [0.7, 0.4, 30], 'hex' => '#ff8800'];

		$result = $this->serializer()->serializeColor(value: $value);

		$this->assertSame('#ff8800', $result['value']);
		$this->assertSame(['reason' => 'out-of-gamut-hex-fallback', 'original' => $value], $result['adapted']);
	}//end testAColourOutsideTheGamutUsesItsHexFallback()

	/**
	 * The CSS text a colour was written as is kept when it means the same colour.
	 *
	 * @return void
	 */
	public function testTheOriginalCssTextIsKeptWhenItMeansTheSameColour(): void {
		$object = ['colorSpace' => 'srgb', 'components' => [1, 0, 0]];
		$serializer = $this->serializer();

		$this->assertSame('rgb(255 0 0)', $serializer->originalText(leaf: ['css' => 'rgb(255 0 0)'], value: $object, type: 'color'));
		$this->assertSame('hsl(0 100% 50%)', $serializer->originalText(leaf: ['css' => '  hsl(0 100% 50%) '], value: $object, type: 'color'));
	}//end testTheOriginalCssTextIsKeptWhenItMeansTheSameColour()

	/**
	 * The value stays as it is when the text is another colour, missing, blank, in a space that is not sRGB, or the type is not a colour.
	 *
	 * @return void
	 */
	public function testTheValueStaysWhenTheTextCannotStandForIt(): void {
		$object = ['colorSpace' => 'srgb', 'components' => [1, 0, 0]];
		$serializer = $this->serializer();

		$this->assertSame($object, $serializer->originalText(leaf: ['css' => '#00f'], value: $object, type: 'color'));
		$this->assertSame($object, $serializer->originalText(leaf: [], value: $object, type: 'color'));
		$this->assertSame($object, $serializer->originalText(leaf: ['css' => ' '], value: $object, type: 'color'));
		$this->assertSame($object, $serializer->originalText(leaf: ['css' => 'rgb(255 0 0)'], value: $object, type: 'dimension'));
		$this->assertSame('#f00', $serializer->originalText(leaf: ['css' => 'rgb(255 0 0)'], value: '#f00', type: 'color'));

		$oklab = ['colorSpace' => 'oklab', 'components' => [0.5, 0, 0]];
		$this->assertSame($oklab, $serializer->originalText(leaf: ['css' => 'oklab(0.5 0 0)'], value: $oklab, type: 'color'));
	}//end testTheValueStaysWhenTheTextCannotStandForIt()
}//end class
