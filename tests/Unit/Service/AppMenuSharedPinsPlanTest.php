<?php

/**
 * Tests for the rules that bring the pins and the bar in OpenProject together.
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V.
 *
 * @category  Test
 * @package   OCA\Thematiq
 * @author    Conduction <info@conduction.nl>
 * @copyright 2026 Conduction B.V.
 * @license   EUPL-1.2 https://joinup.ec.europa.eu/collection/eupl/eupl-text-eupl-12
 * @link      https://github.com/ConductionNL/thematiq
 */

declare(strict_types=1);

namespace OCA\Thematiq\Tests\Unit\Service;

use OCA\Thematiq\Service\AppMenuSharedPinsPlan;
use PHPUnit\Framework\TestCase;

/**
 * The pure rules of the shared pins.
 *
 * @spec openspec/specs/apps-menu-pins/spec.md#requirement-the-pins-and-the-bar-in-openproject-are-the-same
 */
class AppMenuSharedPinsPlanTest extends TestCase {

	/**
	 * A sync context.
	 *
	 * @param array<int, string> $pins The pins here.
	 * @param array<int, string>|null $apps The bar in OpenProject.
	 * @param array<string, mixed> $agreed What both sides agreed on.
	 *
	 * @return array<string, mixed>
	 */
	private function context(array $pins, ?array $apps, array $agreed): array {
		return [
			'user' => 'anna',
			'pins' => $pins,
			'bar' => ['apps' => $apps, 'known' => ['files', 'mail', 'talk'], 'version' => 'v2'],
			'agreed' => $agreed,
		];
	}//end context()

	/**
	 * The first time both lists are joined, the pins here first.
	 *
	 * @return void
	 */
	public function testTheFirstTimeBothListsAreJoined(): void {
		$ctx = $this->context(pins: ['files', 'mail'], apps: ['mail', 'talk'], agreed: []);

		$this->assertSame(expected: ['files', 'mail', 'talk'], actual: (new AppMenuSharedPinsPlan())->wanted(ctx: $ctx));
	}//end testTheFirstTimeBothListsAreJoined()

	/**
	 * Two empty lists the first time want nothing.
	 *
	 * @return void
	 */
	public function testTwoEmptyListsWantNothing(): void {
		$ctx = $this->context(pins: [], apps: [], agreed: []);

		$this->assertNull(actual: (new AppMenuSharedPinsPlan())->wanted(ctx: $ctx));
	}//end testTwoEmptyListsWantNothing()

	/**
	 * A change made here wins, also when the bar changed too.
	 *
	 * @return void
	 */
	public function testPinsChangedHereWin(): void {
		$ctx = $this->context(pins: ['files'], apps: ['talk'], agreed: ['pins' => ['files', 'mail'], 'version' => 'v1']);
		$plan = new AppMenuSharedPinsPlan();

		$this->assertSame(expected: ['files'], actual: $plan->wanted(ctx: $ctx));
		$this->assertTrue(condition: $plan->changedHere(ctx: $ctx));
	}//end testPinsChangedHereWin()

	/**
	 * A bar changed in OpenProject comes back, and keeps a pin it cannot hold in its place.
	 *
	 * @return void
	 */
	public function testABarChangedThereComesBackAndKeepsAPinItCannotHold(): void {
		$ctx = $this->context(pins: ['files', 'dashboard'], apps: ['mail', 'files'], agreed: ['pins' => ['files', 'dashboard'], 'version' => 'v1']);
		$plan = new AppMenuSharedPinsPlan();

		$this->assertSame(expected: ['mail', 'dashboard', 'files'], actual: $plan->wanted(ctx: $ctx));
		$this->assertFalse(condition: $plan->changedHere(ctx: $ctx));
	}//end testABarChangedThereComesBackAndKeepsAPinItCannotHold()

	/**
	 * A bar as it was agreed, or one that cannot be read, wants nothing.
	 *
	 * @return void
	 */
	public function testAnUnchangedOrUnreadableBarWantsNothing(): void {
		$agreed = ['pins' => ['files'], 'version' => 'v2'];
		$plan = new AppMenuSharedPinsPlan();

		$this->assertNull(actual: $plan->wanted(ctx: $this->context(pins: ['files'], apps: ['mail'], agreed: $agreed)));
		$this->assertNull(actual: $plan->wanted(ctx: $this->context(pins: ['files'], apps: null, agreed: ['pins' => ['files'], 'version' => 'v1'])));
	}//end testAnUnchangedOrUnreadableBarWantsNothing()

	/**
	 * The first time, pins here count as a change only when there are some.
	 *
	 * @return void
	 */
	public function testTheFirstTimeOnlyExistingPinsCountAsChanged(): void {
		$plan = new AppMenuSharedPinsPlan();

		$this->assertTrue(condition: $plan->changedHere(ctx: $this->context(pins: ['files'], apps: [], agreed: [])));
		$this->assertFalse(condition: $plan->changedHere(ctx: $this->context(pins: [], apps: ['mail'], agreed: [])));
	}//end testTheFirstTimeOnlyExistingPinsCountAsChanged()

	/**
	 * Pins are reported only when they differ from before.
	 *
	 * @return void
	 */
	public function testPinsAreReportedOnlyWhenTheyDiffer(): void {
		$plan = new AppMenuSharedPinsPlan();

		$this->assertNull(actual: $plan->changedOrNull(stored: ['files'], pins: ['files']));
		$this->assertSame(expected: ['mail'], actual: $plan->changedOrNull(stored: ['mail'], pins: ['files']));
	}//end testPinsAreReportedOnlyWhenTheyDiffer()
}//end class
