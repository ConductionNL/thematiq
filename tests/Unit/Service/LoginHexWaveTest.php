<?php

/**
 * Unit tests for LoginHexWave.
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
 * @spec openspec/changes/login-hex-wave/specs/login-hex-wave/spec.md
 */

declare(strict_types=1);

namespace OCA\Thematiq\Tests\Unit\Service;

use OCA\Thematiq\Service\LoginHexWave;
use PHPUnit\Framework\TestCase;

/**
 * The `hex_wave` block of a set's login copy.
 */
class LoginHexWaveTest extends TestCase {
	/**
	 * A full block comes through in camel case.
	 *
	 * @return void
	 */
	public function testFullBlock(): void {
		$block = LoginHexWave::fromSource(
			source: ['hex_wave' => ['origin_x' => '20%', 'origin_y' => 180, 'cell' => 38, 'emblem' => 'img/logos/conduction-new-emblem-white.svg']]
		);
		$this->assertSame(
			expected: ['originX' => '20%', 'originY' => 180, 'cell' => 38, 'emblem' => 'img/logos/conduction-new-emblem-white.svg'],
			actual: $block
		);
	}//end testFullBlock()

	/**
	 * The narrow origin comes through beside the wide one.
	 *
	 * @return void
	 */
	public function testNarrowOrigin(): void {
		$block = LoginHexWave::fromSource(
			source: ['hex_wave' => ['origin_x' => 100, 'origin_y' => 84, 'origin_x_narrow' => 48, 'origin_y_narrow' => '6%']]
		);
		$this->assertSame(
			expected: ['originX' => 100, 'originY' => 84, 'originXNarrow' => 48, 'originYNarrow' => '6%'],
			actual: $block
		);
	}//end testNarrowOrigin()

	/**
	 * No block, or a block that is switched off, draws nothing.
	 *
	 * @return void
	 */
	public function testAbsentOrOff(): void {
		$this->assertNull(actual: LoginHexWave::fromSource(source: []));
		$this->assertNull(actual: LoginHexWave::fromSource(source: ['hex_wave' => 'yes']));
		$this->assertNull(actual: LoginHexWave::fromSource(source: ['hex_wave' => ['enabled' => false, 'cell' => 38]]));
	}//end testAbsentOrOff()

	/**
	 * An empty block draws the grid with the defaults.
	 *
	 * @return void
	 */
	public function testEmptyBlockUsesDefaults(): void {
		$this->assertSame(expected: [], actual: LoginHexWave::fromSource(source: ['hex_wave' => []]));
	}//end testEmptyBlockUsesDefaults()

	/**
	 * Invalid values are left out, one by one.
	 *
	 * @return void
	 */
	public function testInvalidValuesAreLeftOut(): void {
		$block = LoginHexWave::fromSource(
			source: ['hex_wave' => [
				'origin_x' => '150%',
				'origin_y' => 'calc(1px)',
				'cell' => 2,
				'emblem' => '../../config/config.php',
			]]
		);
		$this->assertSame(expected: [], actual: $block);
		$this->assertSame(expected: [], actual: LoginHexWave::fromSource(source: ['hex_wave' => ['emblem' => 'https://evil.example/x.svg']]));
	}//end testInvalidValuesAreLeftOut()

	/**
	 * Origins are px or percentages within bounds.
	 *
	 * @return void
	 */
	public function testIsOrigin(): void {
		$this->assertTrue(condition: LoginHexWave::isOrigin(value: 0));
		$this->assertTrue(condition: LoginHexWave::isOrigin(value: 12.5));
		$this->assertTrue(condition: LoginHexWave::isOrigin(value: '100%'));
		$this->assertTrue(condition: LoginHexWave::isOrigin(value: '7.5%'));
		$this->assertFalse(condition: LoginHexWave::isOrigin(value: -1));
		$this->assertFalse(condition: LoginHexWave::isOrigin(value: '101%'));
		$this->assertFalse(condition: LoginHexWave::isOrigin(value: '20px'));
		$this->assertFalse(condition: LoginHexWave::isOrigin(value: null));
	}//end testIsOrigin()
}//end class
