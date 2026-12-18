<?php

/**
 * One argument of a CSS colour function: percentages and hue units.
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V.
 *
 * @category  Test
 * @package   OCA\Thematiq\Tests\Unit\Service
 * @author    Conduction <info@conduction.nl>
 * @copyright 2026 Conduction B.V.
 * @license   EUPL-1.2 https://joinup.ec.europa.eu/collection/eupl/eupl-text-eupl-12
 * @link      https://github.com/ConductionNL/thematiq
 *
 * @spec openspec/specs/token-set-converter/spec.md#requirement-an-oklch-or-oklab-colour-becomes-hex
 */

declare(strict_types=1);

namespace OCA\Thematiq\Tests\Unit\Service;

use OCA\Thematiq\Service\ColourArgument;
use PHPUnit\Framework\Attributes\CoversClass;
use PHPUnit\Framework\TestCase;

/**
 * The argument readers.
 */
#[CoversClass(ColourArgument::class)]
class ColourArgumentTest extends TestCase {

	/**
	 * Only a value ending in `%` is a percentage.
	 *
	 * @return void
	 */
	public function testPercentage(): void {
		$argument = new ColourArgument();

		$this->assertNull($argument->percentage(part: '50'));
		$this->assertSame(expected: 50.0, actual: $argument->percentage(part: '50%'));
		$this->assertNull($argument->percentage(part: 'abc%'));
	}//end testPercentage()

	/**
	 * A hue in degrees, turns or radians becomes degrees; anything else is no hue.
	 *
	 * @return void
	 */
	public function testHueDegrees(): void {
		$argument = new ColourArgument();

		$this->assertNull($argument->hueDegrees(part: 'red'));
		$this->assertSame(expected: 120.0, actual: $argument->hueDegrees(part: '120deg'));
		$this->assertSame(expected: 120.0, actual: $argument->hueDegrees(part: '120'));
		$this->assertSame(expected: 180.0, actual: $argument->hueDegrees(part: '0.5turn'));
		$this->assertEqualsWithDelta(expected: 180.0, actual: $argument->hueDegrees(part: M_PI . 'rad'), delta: 1e-9);
	}//end testHueDegrees()
}//end class
