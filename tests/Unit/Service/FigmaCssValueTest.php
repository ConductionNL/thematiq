<?php

/**
 * Tests for FigmaCssValue.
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

use OCA\Thematiq\Service\FigmaCssValue;
use PHPUnit\Framework\Attributes\CoversClass;
use PHPUnit\Framework\TestCase;

/**
 * A token value becomes CSS, a reference becomes var(), and a reference cycle is found.
 */
#[CoversClass(FigmaCssValue::class)]
final class FigmaCssValueTest extends TestCase {

	/**
	 * A plain value comes back trimmed; a reference to a token of the file becomes var().
	 *
	 * @return void
	 */
	public function testPlainValuesAndReferencesBecomeCss(): void {
		$css    = new FigmaCssValue();
		$leaves = ['color.primary' => ['token' => ['$value' => '#fff']]];

		$this->assertSame('16px', $css->cssValue(value: ' 16px ', leaves: $leaves));
		$this->assertSame('var(--color-primary)', $css->cssValue(value: '{color.primary}', leaves: $leaves));
		$this->assertSame('1', $css->cssValue(value: 1, leaves: $leaves));
	}

	/**
	 * A boolean, an empty value, a sum over references and an unknown reference have no CSS value.
	 *
	 * @return void
	 */
	public function testValuesWithoutCssAreNull(): void {
		$css    = new FigmaCssValue();
		$leaves = ['color.primary' => ['token' => ['$value' => '#fff']]];

		$this->assertNull($css->cssValue(value: true, leaves: $leaves));
		$this->assertNull($css->cssValue(value: '  ', leaves: $leaves));
		$this->assertNull($css->cssValue(value: '{color.primary} + 4px', leaves: $leaves));
		$this->assertNull($css->cssValue(value: '{color.missing}', leaves: $leaves));
	}

	/**
	 * A chain of references that returns to a token already passed is a cycle.
	 *
	 * @return void
	 */
	public function testAReferenceCycleIsFound(): void {
		$css    = new FigmaCssValue();
		$leaves = [
			'a.one'   => ['token' => ['$value' => '{a.two}']],
			'a.two'   => ['token' => ['$value' => '{a.one}']],
			'a.self'  => ['token' => ['$value' => '{a.self}']],
			'a.plain' => ['token' => ['$value' => '4px']],
			'a.tail'  => ['token' => ['$value' => '{a.plain}']],
			'a.dead'  => ['token' => ['$value' => '{a.nowhere}']],
			'a.num'   => ['token' => ['$value' => 4]],
		];

		$this->assertTrue($css->cycles(start: 'a.one', leaves: $leaves));
		$this->assertTrue($css->cycles(start: 'a.self', leaves: $leaves));
		$this->assertFalse($css->cycles(start: 'a.tail', leaves: $leaves));
		$this->assertFalse($css->cycles(start: 'a.plain', leaves: $leaves));
		$this->assertFalse($css->cycles(start: 'a.dead', leaves: $leaves));
		$this->assertFalse($css->cycles(start: 'a.num', leaves: $leaves));
		$this->assertFalse($css->cycles(start: 'a.unknown', leaves: $leaves));
	}
}//end class
