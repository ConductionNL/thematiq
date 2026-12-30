<?php

/**
 * Tests that the Zuiddrecht control border is 3:1 on every ground it sits on.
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
 *
 * @spec openspec/specs/control-border-three-to-one/spec.md
 */

declare(strict_types=1);

namespace OCA\Thematiq\Tests\Unit\Service;

use OCA\Thematiq\Service\ContrastService;
use PHPUnit\Framework\TestCase;

/**
 * The border colour is read from the shipped set, so a change to the set that drops it under 3:1 fails here.
 */
class ControlBorderThreeToOneTest extends TestCase {

	/**
	 * The grounds a control sits on in the Zuiddrecht set, named after the set's own comment.
	 *
	 * @var array<string, string>
	 */
	private const GROUNDS = [
		'white'            => '#FFFFFF',
		'the page ground'  => '#F5F6F8',
		'the bulk band'    => '#EAF0F7',
		'the switch ground' => '#ECEEF1',
	];

	/**
	 * The control border declared by the shipped Zuiddrecht set.
	 *
	 * @return string The colour literal.
	 */
	private function controlBorder(): string {
		$css = (string)file_get_contents(\dirname(__DIR__, 3) . '/css/tokens/zuiddrecht.css');
		$this->assertSame(
			expected: 1,
			actual: preg_match('/--nldesign-color-border-dark:\s*(#[0-9A-Fa-f]{6})\s*;/', $css, $match),
			message: 'the set declares its control border as a hex colour'
		);

		return $match[1];
	}

	/**
	 * A secondary header button's border is #828A95, 3.23:1 against the page ground.
	 *
	 * @return void
	 */
	public function testABoardButtonBorderOnThePageGround(): void {
		$border = $this->controlBorder();
		$this->assertSame(expected: '#828A95', actual: strtoupper($border));

		$ratio = (new ContrastService())->measure(foreground: $border, background: '#F5F6F8');
		$this->assertEqualsWithDelta(expected: 3.23, actual: (float)$ratio, delta: 0.01);
	}

	/**
	 * The border is at least 3:1 against white, the page ground, the bulk band and the switch ground.
	 *
	 * @return void
	 */
	public function testTheBorderIsThreeToOneOnEveryGround(): void {
		$border   = $this->controlBorder();
		$contrast = new ContrastService();

		foreach (self::GROUNDS as $name => $ground) {
			$ratio = $contrast->measure(foreground: $border, background: $ground);
			$this->assertNotNull(actual: $ratio, message: 'the ratio against ' . $name . ' is measurable');
			$this->assertGreaterThanOrEqual(minimum: 3.0, actual: $ratio, message: 'the control border is under 3:1 on ' . $name);
		}
	}

	/**
	 * A lighter border than the shipped one would fail the check, so the check can fail.
	 *
	 * @return void
	 */
	public function testALighterBorderWouldNotPass(): void {
		$ratio = (new ContrastService())->measure(foreground: '#B0B6BE', background: '#F5F6F8');

		$this->assertLessThan(maximum: 3.0, actual: (float)$ratio);
	}
}
