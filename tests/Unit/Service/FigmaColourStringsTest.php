<?php

/**
 * Tests for FigmaColourStrings with a colour without a hex.
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V.
 *
 * @category  Tests
 * @package   OCA\Thematiq
 * @author    Conduction <info@conduction.nl>
 * @copyright 2026 Conduction B.V.
 * @license   EUPL-1.2 https://joinup.ec.europa.eu/collection/eupl/eupl-text-eupl-12
 * @link      https://github.com/ConductionNL/thematiq
 */

declare(strict_types=1);

namespace OCA\Thematiq\Tests\Unit\Service;

use OCA\Thematiq\Service\FigmaColourStrings;
use PHPUnit\Framework\Attributes\CoversClass;
use PHPUnit\Framework\TestCase;

/**
 * A colour object without a usable hex stays as it is.
 */
#[CoversClass(FigmaColourStrings::class)]
final class FigmaColourStringsTest extends TestCase {

	/**
	 * A colour with a bad or missing hex has no string, and the token keeps its object.
	 *
	 * @return void
	 */
	public function testAColourWithoutAHexKeepsItsObject(): void {
		$strings = new FigmaColourStrings();
		$this->assertNull($strings->colourString(value: ['hex' => '#abc']));
		$this->assertNull($strings->colourString(value: ['colorSpace' => 'srgb']));

		$token = ['$type' => 'color', '$value' => ['colorSpace' => 'srgb', 'components' => [1, 0, 0]]];
		$this->assertSame(expected: ['brand' => $token], actual: $strings->withColourStrings(node: ['brand' => $token]));
	}//end testAColourWithoutAHexKeepsItsObject()

	/**
	 * A colour with a hex becomes a string; a translucent one an rgba().
	 *
	 * @return void
	 */
	public function testAColourWithAHexBecomesAString(): void {
		$strings = new FigmaColourStrings();
		$this->assertSame(expected: '#aabbcc', actual: $strings->colourString(value: ['hex' => '#AABBCC']));
		$this->assertSame(expected: 'rgba(170, 187, 204, 0.5)', actual: $strings->colourString(value: ['hex' => '#AABBCC', 'alpha' => 0.5]));
	}//end testAColourWithAHexBecomesAString()
}//end class
