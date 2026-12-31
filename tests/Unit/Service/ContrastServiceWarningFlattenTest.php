<?php

/**
 * ContrastService reports a failing pair and flattens a translucent colour.
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V.
 *
 * @category  Test
 * @package   OCA\Thematiq\Tests\Unit
 * @author    Conduction <info@conduction.nl>
 * @copyright 2026 Conduction B.V.
 * @license   EUPL-1.2 https://joinup.ec.europa.eu/collection/eupl/eupl-text-eupl-12
 * @link      https://github.com/ConductionNL/thematiq
 *
 * @spec openspec/specs/token-set-contrast-audit/spec.md#requirement-translucent-colours-are-measured-as-they-render
 */

declare(strict_types=1);

namespace OCA\Thematiq\Tests\Unit\Service;

use OCA\Thematiq\Service\ContrastService;
use PHPUnit\Framework\TestCase;

/**
 * A pair under its threshold warns, an unmeasurable one is unevaluated, and a translucent colour flattens over its background.
 */
class ContrastServiceWarningFlattenTest extends TestCase {

	/**
	 * The service under test.
	 *
	 * @var ContrastService
	 */
	private ContrastService $service;

	/**
	 * Build the service.
	 *
	 * @return void
	 */
	protected function setUp(): void {
		$this->service = new ContrastService();
	}//end setUp()

	/**
	 * A ratio at or above the threshold gives no warning.
	 *
	 * @return void
	 */
	public function testRatioWarningIsNullWhenThePairPasses(): void {
		$pair = ['fg' => '--a', 'bg' => '--b', 'threshold' => 4.5];

		$this->assertNull(actual: $this->service->ratioWarning(pair: $pair, ratio: 4.5));
		$this->assertNull(actual: $this->service->ratioWarning(pair: $pair, ratio: 12.0));
	}//end testRatioWarningIsNullWhenThePairPasses()

	/**
	 * A ratio under the threshold warns with the rounded ratio.
	 *
	 * @return void
	 */
	public function testRatioWarningNamesAPairBelowItsThreshold(): void {
		$pair = ['fg' => '--a', 'bg' => '--b', 'threshold' => 4.5];

		$this->assertSame(
			expected: ['pair' => '--a vs --b', 'ratio' => 3.46, 'threshold' => 4.5, 'level' => 'AA'],
			actual: $this->service->ratioWarning(pair: $pair, ratio: 3.4567)
		);
	}//end testRatioWarningNamesAPairBelowItsThreshold()

	/**
	 * A pair that could not be measured is flagged unevaluated, never passed.
	 *
	 * @return void
	 */
	public function testRatioWarningFlagsAnUnmeasuredPairAsUnevaluated(): void {
		$pair = ['fg' => '--a', 'bg' => '--b', 'threshold' => 3.0];

		$this->assertSame(
			expected: ['pair' => '--a vs --b', 'ratio' => null, 'threshold' => 3.0, 'level' => 'AA', 'unevaluated' => true],
			actual: $this->service->ratioWarning(pair: $pair, ratio: null)
		);
	}//end testRatioWarningFlagsAnUnmeasuredPairAsUnevaluated()

	/**
	 * A translucent colour becomes the opaque hex it renders as over the background.
	 *
	 * @return void
	 */
	public function testFlattenBlendsATranslucentColourOverItsBackground(): void {
		$this->assertSame(
			expected: '#bfbfbf',
			actual: $this->service->flatten(value: 'rgba(0, 0, 0, 0.25)', under: [255, 255, 255])
		);
	}//end testFlattenBlendsATranslucentColourOverItsBackground()

	/**
	 * An opaque colour, and a value that is no colour, are not flattened.
	 *
	 * @return void
	 */
	public function testFlattenLeavesOpaqueAndUnreadableValuesAlone(): void {
		$this->assertNull(actual: $this->service->flatten(value: '#123456', under: [255, 255, 255]));
		$this->assertNull(actual: $this->service->flatten(value: 'rgba(0, 0, 0, 1)', under: [255, 255, 255]));
		$this->assertNull(actual: $this->service->flatten(value: 'not-a-colour', under: [255, 255, 255]));
	}//end testFlattenLeavesOpaqueAndUnreadableValuesAlone()
}//end class
