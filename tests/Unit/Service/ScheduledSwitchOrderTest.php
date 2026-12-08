<?php

/**
 * Unit tests for ScheduledSwitchOrder.
 *
 * @category Test
 * @package  OCA\Thematiq\Tests\Unit\Service
 *
 * @author    Conduction Development Team <info@conduction.nl>
 * @copyright 2026 Conduction B.V.
 * @license   EUPL-1.2 https://joinup.ec.europa.eu/collection/eupl/eupl-text-eupl-12
 *
 * @link https://conduction.nl
 *
 * @spec openspec/specs/scheduled-switch/spec.md
 */

declare(strict_types=1);

namespace OCA\Thematiq\Tests\Unit\Service;

use OCA\Thematiq\Service\ScheduledSwitchOrder;
use PHPUnit\Framework\Attributes\CoversClass;
use PHPUnit\Framework\TestCase;

/**
 * Tests for the order a run handles scheduled switches in.
 */
#[CoversClass(ScheduledSwitchOrder::class)]
class ScheduledSwitchOrderTest extends TestCase {

	/**
	 * A running switch without an end sorts last; an end sorts before a start at the same time.
	 *
	 * @return void
	 */
	public function testARunningSwitchWithoutAnEndSortsLast(): void {
		$entries = [
			['status' => 'running', 'startAt' => '2026-01-01T00:00:00Z'],
			['status' => 'planned', 'startAt' => '2026-03-01T00:00:00Z'],
			['status' => 'running', 'startAt' => '2026-01-01T00:00:00Z', 'endAt' => '2026-03-01T00:00:00Z'],
			['startAt' => '2026-02-01T00:00:00Z'],
		];

		$this->assertSame(expected: [3, 2, 1, 0], actual: (new ScheduledSwitchOrder())->dueOrder(entries: $entries));
	}//end testARunningSwitchWithoutAnEndSortsLast()
}//end class
