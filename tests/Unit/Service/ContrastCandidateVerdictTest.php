<?php

/**
 * Unit tests for ContrastCandidateVerdict, the per-candidate contrast verdict.
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V.
 *
 * @spec openspec/specs/app-token-set-selection/spec.md
 */

declare(strict_types=1);

namespace OCA\Thematiq\Tests\Unit\Service;

use OCA\Thematiq\Service\ContrastCandidateVerdict;
use OCA\Thematiq\Service\ContrastService;
use PHPUnit\Framework\TestCase;

/**
 * Tests for ContrastCandidateVerdict.
 */
class ContrastCandidateVerdictTest extends TestCase {
	/**
	 * The verdict under test, over the real contrast measurement.
	 *
	 * @var ContrastCandidateVerdict
	 */
	private ContrastCandidateVerdict $verdict;

	/**
	 * Build the verdict.
	 *
	 * @return void
	 */
	protected function setUp(): void {
		$this->verdict = new ContrastCandidateVerdict(contrast: new ContrastService());
	}//end setUp()

	/**
	 * Black text on white passes at the text threshold with the full ratio.
	 *
	 * @return void
	 */
	public function testTextThatReachesTheTextThresholdPasses(): void {
		$result = $this->verdict->verdictOf(
			candidate: ['name' => '--body', 'role' => 'text', 'value' => '#000000'],
			background: '#ffffff'
		);

		$this->assertSame(
			expected: ['name' => '--body', 'ratio' => 21.0, 'threshold' => 4.5, 'level' => 'AA', 'pass' => true],
			actual: $result
		);
	}//end testTextThatReachesTheTextThresholdPasses()

	/**
	 * A mid grey fails as text (4.5:1) but passes as a UI colour (3:1).
	 *
	 * @return void
	 */
	public function testTheThresholdFollowsTheRole(): void {
		$asText = $this->verdict->verdictOf(
			candidate: ['name' => '--grey', 'role' => 'text', 'value' => '#888888'],
			background: '#ffffff'
		);
		$asUi = $this->verdict->verdictOf(
			candidate: ['name' => '--grey', 'role' => 'ui', 'value' => '#888888'],
			background: '#ffffff'
		);

		$this->assertSame(expected: $asUi['ratio'], actual: $asText['ratio']);
		$this->assertSame(expected: 4.5, actual: $asText['threshold']);
		$this->assertFalse(condition: $asText['pass']);
		$this->assertSame(expected: 3.0, actual: $asUi['threshold']);
		$this->assertTrue(condition: $asUi['pass']);
	}//end testTheThresholdFollowsTheRole()

	/**
	 * A colour too close to the background fails at either threshold.
	 *
	 * @return void
	 */
	public function testALowRatioFails(): void {
		$result = $this->verdict->verdictOf(
			candidate: ['name' => '--pale', 'role' => 'ui', 'value' => '#eeeeee'],
			background: '#ffffff'
		);

		$this->assertFalse(condition: $result['pass']);
		$this->assertLessThan(maximum: 3.0, actual: $result['ratio']);
	}//end testALowRatioFails()

	/**
	 * A value that cannot be measured is unevaluated and never passes.
	 *
	 * @return void
	 */
	public function testAnUnmeasurableValueIsUnevaluatedNotPassing(): void {
		$result = $this->verdict->verdictOf(
			candidate: ['name' => '--odd', 'role' => 'text', 'value' => 'not-a-colour'],
			background: '#ffffff'
		);

		$this->assertSame(
			expected: [
				'name' => '--odd',
				'ratio' => null,
				'threshold' => 4.5,
				'level' => 'AA',
				'pass' => false,
				'unevaluated' => true,
			],
			actual: $result
		);
	}//end testAnUnmeasurableValueIsUnevaluatedNotPassing()

	/**
	 * A translucent candidate is measured blended over the background.
	 *
	 * @return void
	 */
	public function testATranslucentCandidateIsMeasuredBlended(): void {
		$solid = $this->verdict->verdictOf(
			candidate: ['name' => '--veil', 'role' => 'ui', 'value' => '#000000'],
			background: '#ffffff'
		);
		$veil = $this->verdict->verdictOf(
			candidate: ['name' => '--veil', 'role' => 'ui', 'value' => 'rgba(0, 0, 0, 0.1)'],
			background: '#ffffff'
		);

		$this->assertLessThan(maximum: $solid['ratio'], actual: $veil['ratio']);
		$this->assertFalse(condition: $veil['pass']);
	}//end testATranslucentCandidateIsMeasuredBlended()
}//end class
