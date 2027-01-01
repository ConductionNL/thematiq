<?php

/**
 * Unit tests for ContrastReportCells: the cells the contrast reports share.
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V.
 *
 * @category Test
 * @package  OCA\Thematiq\Tests\Unit\Service
 *
 * @author    Conduction Development Team <dev@conduction.nl>
 * @copyright 2026 Conduction B.V.
 * @license   EUPL-1.2 https://joinup.ec.europa.eu/collection/eupl/eupl-text-eupl-12
 *
 * @link https://conduction.nl
 *
 * @spec openspec/specs/token-set-contrast-audit/spec.md
 */

declare(strict_types=1);

namespace OCA\Thematiq\Tests\Unit\Service;

use OCA\Thematiq\Service\ContrastReportCells;
use PHPUnit\Framework\TestCase;

/**
 * Tests the ratio and threshold cells.
 */
class ContrastReportCellsTest extends TestCase {
	/**
	 * A ratio keeps two decimals and the :1 suffix.
	 *
	 * @return void
	 */
	public function testRatioHasTwoDecimals(): void {
		$cells = new ContrastReportCells();

		$this->assertSame(expected: '4.50:1', actual: $cells->ratio(ratio: 4.5));
		$this->assertSame(expected: '12.35:1', actual: $cells->ratio(ratio: 12.3456));
		$this->assertSame(expected: '1000.00:1', actual: $cells->ratio(ratio: 1000.0));
	}//end testRatioHasTwoDecimals()

	/**
	 * A pair that could not be measured shows an em dash.
	 *
	 * @return void
	 */
	public function testUnmeasuredRatioIsAnEmDash(): void {
		$this->assertSame(expected: '—', actual: (new ContrastReportCells())->ratio(ratio: null));
	}//end testUnmeasuredRatioIsAnEmDash()

	/**
	 * A threshold keeps one decimal and the :1 suffix.
	 *
	 * @return void
	 */
	public function testThresholdHasOneDecimal(): void {
		$cells = new ContrastReportCells();

		$this->assertSame(expected: '3.0:1', actual: $cells->threshold(threshold: 3.0));
		$this->assertSame(expected: '4.5:1', actual: $cells->threshold(threshold: 4.5));
		$this->assertSame(expected: '7.0:1', actual: $cells->threshold(threshold: 7.0));
	}//end testThresholdHasOneDecimal()
}//end class
