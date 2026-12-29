<?php

/**
 * Unit tests for SetOrder: the order token sets are listed in.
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
 * @spec openspec/specs/token-sets/spec.md
 */

declare(strict_types=1);

namespace OCA\Thematiq\Tests\Unit\Service;

use OCA\Thematiq\Service\SetOrder;
use PHPUnit\Framework\TestCase;

/**
 * Tests the comparison: listed ids by position, unlisted ids after them, ties by name.
 */
class SetOrderTest extends TestCase {
	/**
	 * Two listed ids compare by their position in the order.
	 *
	 * @return void
	 */
	public function testListedIdsFollowTheOrder(): void {
		$order = new SetOrder(order: ['b', 'a']);

		$this->assertLessThan(expected: 0, actual: $order->compare(first: 'b', second: 'a'));
		$this->assertGreaterThan(expected: 0, actual: $order->compare(first: 'a', second: 'b'));
		$this->assertSame(expected: 0, actual: $order->compare(first: 'a', second: 'a'));
	}//end testListedIdsFollowTheOrder()

	/**
	 * A listed id sorts before one that is not listed, in either argument position.
	 *
	 * @return void
	 */
	public function testListedBeforeUnlisted(): void {
		$order = new SetOrder(order: ['z']);

		$this->assertSame(expected: -1, actual: $order->compare(first: 'z', second: 'a'));
		$this->assertSame(expected: 1, actual: $order->compare(first: 'a', second: 'z'));
	}//end testListedBeforeUnlisted()

	/**
	 * Two unlisted ids fall back to a string comparison.
	 *
	 * @return void
	 */
	public function testUnlistedIdsSortByName(): void {
		$order = new SetOrder(order: []);

		$this->assertLessThan(expected: 0, actual: $order->compare(first: 'a', second: 'b'));
		$this->assertGreaterThan(expected: 0, actual: $order->compare(first: 'b', second: 'a'));
	}//end testUnlistedIdsSortByName()

	/**
	 * Used as a sort callback, the order puts listed ids first and the rest alphabetically.
	 *
	 * @return void
	 */
	public function testUsedAsSortCallback(): void {
		$order = new SetOrder(order: ['baarn', 'denhaag']);
		$ids = ['zeta', 'denhaag', 'alpha', 'baarn'];
		usort($ids, [$order, 'compare']);

		$this->assertSame(expected: ['baarn', 'denhaag', 'alpha', 'zeta'], actual: $ids);
	}//end testUsedAsSortCallback()
}//end class
