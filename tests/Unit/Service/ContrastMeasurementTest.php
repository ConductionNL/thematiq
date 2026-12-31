<?php

/**
 * Unit tests for ContrastMeasurement: the pass, fail or unevaluated verdict of
 * a text ratio and a UI ratio against their thresholds.
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V.
 *
 * @spec openspec/specs/token-set-contrast-audit/spec.md#requirement-automated-contrast-audit-over-all-shipped-token-sets
 */

declare(strict_types=1);

namespace OCA\Thematiq\Tests\Unit\Service;

use OCA\Thematiq\Service\ContrastMeasurement;
use PHPUnit\Framework\Attributes\DataProvider;
use PHPUnit\Framework\TestCase;

/**
 * Both ratios must reach their threshold to pass; a missing ratio is unevaluated.
 */
class ContrastMeasurementTest extends TestCase {

	/**
	 * Ratios, thresholds and the verdict they give.
	 *
	 * @return array<string, array{0: float|null, 1: float|null, 2: string}>
	 */
	public static function measurements(): array {
		return [
			'both above'                    => [7.0, 4.0, 'pass'],
			'both exactly on the threshold' => [4.5, 3.0, 'pass'],
			'text just under'               => [4.49, 3.0, 'fail'],
			'ui just under'                 => [4.5, 2.99, 'fail'],
			'both under'                    => [2.0, 1.5, 'fail'],
			'text ratio missing'            => [null, 4.0, 'unevaluated'],
			'ui ratio missing'              => [7.0, null, 'unevaluated'],
			'both missing'                  => [null, null, 'unevaluated'],
		];
	}//end measurements()

	/**
	 * The verdict follows the ratios against the 4.5 and 3.0 thresholds.
	 *
	 * @param float|null $text     The text ratio.
	 * @param float|null $ui       The UI ratio.
	 * @param string     $verdict  The expected verdict.
	 *
	 * @return void
	 */
	#[DataProvider('measurements')]
	public function testTheVerdictFollowsTheRatios(float|null $text, float|null $ui, string $verdict): void {
		$measurement = new ContrastMeasurement(textRatio: $text, uiRatio: $ui, textThreshold: 4.5, uiThreshold: 3.0);

		$this->assertSame($verdict, $measurement->verdict());
	}//end testTheVerdictFollowsTheRatios()

	/**
	 * A missing ratio is unevaluated even when the thresholds are zero.
	 *
	 * @return void
	 */
	public function testAMissingRatioIsUnevaluatedWhateverTheThresholds(): void {
		$measurement = new ContrastMeasurement(textRatio: null, uiRatio: 21.0, textThreshold: 0.0, uiThreshold: 0.0);

		$this->assertSame('unevaluated', $measurement->verdict());
	}//end testAMissingRatioIsUnevaluatedWhateverTheThresholds()

	/**
	 * The thresholds belong to the measurement, so stricter ones turn a pass into a fail.
	 *
	 * @return void
	 */
	public function testStricterThresholdsTurnAPassIntoAFail(): void {
		$lenient = new ContrastMeasurement(textRatio: 5.0, uiRatio: 3.5, textThreshold: 4.5, uiThreshold: 3.0);
		$strict  = new ContrastMeasurement(textRatio: 5.0, uiRatio: 3.5, textThreshold: 7.0, uiThreshold: 3.0);

		$this->assertSame('pass', $lenient->verdict());
		$this->assertSame('fail', $strict->verdict());
		$this->assertSame(7.0, $strict->textThreshold);
	}//end testStricterThresholdsTurnAPassIntoAFail()
}//end class
