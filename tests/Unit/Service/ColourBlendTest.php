<?php

/**
 * Tests for ColourBlend.
 *
 * @category Test
 * @package  OCA\Thematiq\Tests\Unit\Service
 *
 * @author    Conduction Development Team <info@conduction.nl>
 * @copyright 2026 Conduction B.V.
 * @license   EUPL-1.2 https://joinup.ec.europa.eu/collection/eupl/eupl-text-eupl-12
 *
 * SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>
 * SPDX-License-Identifier: EUPL-1.2
 *
 * @link https://conduction.nl
 *
 * @spec openspec/specs/token-set-converter/spec.md
 */

declare(strict_types=1);

namespace OCA\Thematiq\Tests\Unit\Service;

use OCA\Thematiq\Service\ColourBlend;
use OCA\Thematiq\Service\ContrastService;
use PHPUnit\Framework\TestCase;

/**
 * The darken and mix rules of the token converters.
 */
class ColourBlendTest extends TestCase {

	/**
	 * The blend under test, over the real colour parser.
	 *
	 * @return ColourBlend
	 */
	private function blend(): ColourBlend {
		return new ColourBlend(contrast: new ContrastService());

	}//end blend()

	/**
	 * A fraction of 0.5 halves every channel.
	 *
	 * @return void
	 */
	public function testDarkenScalesEveryChannel(): void {
		$this->assertSame(expected: '#640032', actual: $this->blend()->darken(value: '#c80064', fraction: 0.5));

	}//end testDarkenScalesEveryChannel()

	/**
	 * A fraction above 1 is black, a negative one leaves the colour unchanged.
	 *
	 * @return void
	 */
	public function testDarkenClampsTheFraction(): void {
		$this->assertSame(expected: '#000000', actual: $this->blend()->darken(value: '#c80064', fraction: 3.0));
		$this->assertSame(expected: '#c80064', actual: $this->blend()->darken(value: '#c80064', fraction: -1.0));

	}//end testDarkenClampsTheFraction()

	/**
	 * A value that is not a colour comes back as given, from darken and from mix.
	 *
	 * @return void
	 */
	public function testNonColoursComeBackUnchanged(): void {
		$this->assertSame(expected: 'var(--x)', actual: $this->blend()->darken(value: 'var(--x)', fraction: 0.2));
		$this->assertSame(expected: 'var(--x)', actual: $this->blend()->mix(value: 'var(--x)', with: ['colour' => '#ffffff', 'weight' => 0.5]));
		$this->assertSame(expected: '#112233', actual: $this->blend()->mix(value: '#112233', with: ['colour' => 'nope', 'weight' => 0.5]));

	}//end testNonColoursComeBackUnchanged()

	/**
	 * The weight is the share of the first colour that is kept.
	 *
	 * @return void
	 */
	public function testMixKeepsTheWeightOfTheFirstColour(): void {
		$this->assertSame(expected: '#bfbfbf', actual: $this->blend()->mix(value: '#ffffff', with: ['colour' => '#000000', 'weight' => 0.75]));
		$this->assertSame(expected: '#808080', actual: $this->blend()->mix(value: '#808080', with: ['colour' => '#000000', 'weight' => 2.0]));
		$this->assertSame(expected: '#000000', actual: $this->blend()->mix(value: '#808080', with: ['colour' => '#000000', 'weight' => -1.0]));

	}//end testMixKeepsTheWeightOfTheFirstColour()

	/**
	 * Channels render as lowercase `#rrggbb`, clamped to 0-255.
	 *
	 * @return void
	 */
	public function testToHexClampsAndPads(): void {
		$this->assertSame(expected: '#ff0005', actual: ColourBlend::toHex(rgb: [300, -4, 5]));

	}//end testToHexClampsAndPads()
}//end class
