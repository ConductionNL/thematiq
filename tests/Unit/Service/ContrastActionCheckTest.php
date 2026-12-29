<?php

/**
 * Unit tests for ContrastActionCheck.
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V.
 *
 * @spec openspec/specs/action-colour/spec.md#requirement-the-text-on-the-action-colour-is-checked
 */

declare(strict_types=1);

namespace OCA\Thematiq\Tests\Unit\Service;

use OCA\Thematiq\Service\ContrastActionCheck;
use OCA\Thematiq\Service\ContrastService;
use PHPUnit\Framework\TestCase;

/**
 * The text on the action colour is measured only when a set gave the action pair a side of its own.
 *
 * @covers \OCA\Thematiq\Service\ContrastActionCheck
 */
class ContrastActionCheckTest extends TestCase {

	/**
	 * The check under test, over the real contrast service.
	 *
	 * @var ContrastActionCheck
	 */
	private ContrastActionCheck $check;

	/**
	 * Build the check before each test.
	 *
	 * @return void
	 */
	protected function setUp(): void {
		parent::setUp();
		$this->check = new ContrastActionCheck(contrast: new ContrastService());
	}//end setUp()

	/**
	 * A set without an action pair has nothing of its own to measure.
	 *
	 * @return void
	 */
	public function testASetWithoutAnActionPairIsNotChecked(): void {
		$this->assertSame(expected: [], actual: $this->check->warnings(declarations: []));
		$this->assertSame(expected: [], actual: $this->check->warnings(declarations: ['--nldesign-color-action' => '#ffffff']));
		$this->assertSame(expected: [], actual: $this->check->warnings(declarations: ['--nldesign-color-action-text' => '#000000']));
	}//end testASetWithoutAnActionPairIsNotChecked()

	/**
	 * An action pair that is the primary pair again is left to the primary check.
	 *
	 * @return void
	 */
	public function testThePrimaryPairIsNotMeasuredTwice(): void {
		$declarations = [
			'--nldesign-color-primary' => '#ffff00',
			'--nldesign-color-primary-text' => '#ffffff',
		];
		$this->assertSame(expected: [], actual: $this->check->warnings(declarations: $declarations));

		$declarations['--nldesign-color-action'] = '#ffff00';
		$declarations['--nldesign-color-action-text'] = '#ffffff';
		$this->assertSame(expected: [], actual: $this->check->warnings(declarations: $declarations));
	}//end testThePrimaryPairIsNotMeasuredTwice()

	/**
	 * A weak action pair gives one warning naming the action tokens and the rounded ratio.
	 *
	 * @return void
	 */
	public function testAWeakActionPairGivesOneWarning(): void {
		$warnings = $this->check->warnings(declarations: [
			'--nldesign-color-action' => '#ffff00',
			'--nldesign-color-action-text' => '#ffffff',
		]);

		$this->assertCount(expectedCount: 1, haystack: $warnings);
		$this->assertSame(expected: '--nldesign-color-action-text vs --nldesign-color-action', actual: $warnings[0]['pair']);
		$this->assertSame(expected: ContrastService::ROLE_TEXT_THRESHOLD, actual: $warnings[0]['threshold']);
		$this->assertSame(expected: 'AA', actual: $warnings[0]['level']);
		$this->assertEqualsWithDelta(expected: 1.07, actual: $warnings[0]['ratio'], delta: 0.01);
	}//end testAWeakActionPairGivesOneWarning()

	/**
	 * A strong action pair gives no warning.
	 *
	 * @return void
	 */
	public function testAStrongActionPairGivesNoWarning(): void {
		$this->assertSame(expected: [], actual: $this->check->warnings(declarations: [
			'--nldesign-color-action' => '#000000',
			'--nldesign-color-action-text' => '#ffffff',
		]));
	}//end testAStrongActionPairGivesNoWarning()

	/**
	 * Each side of the action pair falls back to its primary counterpart.
	 *
	 * @return void
	 */
	public function testEachSideFallsBackToThePrimary(): void {
		$onlyAction = $this->check->warnings(declarations: [
			'--nldesign-color-primary-text' => '#ffffff',
			'--nldesign-color-action' => '#ffff00',
		]);
		$this->assertCount(expectedCount: 1, haystack: $onlyAction);

		$onlyText = $this->check->warnings(declarations: [
			'--nldesign-color-primary' => '#ffffff',
			'--nldesign-color-action-text' => '#ffff00',
		]);
		$this->assertCount(expectedCount: 1, haystack: $onlyText);
	}//end testEachSideFallsBackToThePrimary()

	/**
	 * A colour that cannot be parsed is reported as unevaluated.
	 *
	 * @return void
	 */
	public function testAnUnparsableColourIsUnevaluated(): void {
		$warnings = $this->check->warnings(declarations: [
			'--nldesign-color-action' => 'var(--other)',
			'--nldesign-color-action-text' => '#ffffff',
		]);

		$this->assertCount(expectedCount: 1, haystack: $warnings);
		$this->assertNull(actual: $warnings[0]['ratio']);
		$this->assertTrue(condition: $warnings[0]['unevaluated']);
	}//end testAnUnparsableColourIsUnevaluated()

	/**
	 * A translucent action colour is measured over the page background.
	 *
	 * @return void
	 */
	public function testATranslucentActionIsMeasuredOverThePage(): void {
		$declarations = [
			'--nldesign-color-action' => 'rgba(0, 0, 0, 0.5)',
			'--nldesign-color-action-text' => '#ffffff',
		];
		$onWhite = $this->check->warnings(declarations: $declarations + ['--nldesign-color-background' => '#ffffff']);
		$onBlack = $this->check->warnings(declarations: $declarations + ['--nldesign-color-background' => '#000000']);

		$this->assertCount(expectedCount: 1, haystack: $onWhite);
		$this->assertEqualsWithDelta(expected: 3.95, actual: $onWhite[0]['ratio'], delta: 0.01);
		$this->assertSame(expected: [], actual: $onBlack);
	}//end testATranslucentActionIsMeasuredOverThePage()
}//end class
