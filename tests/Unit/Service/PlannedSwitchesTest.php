<?php

/**
 * Unit tests for PlannedSwitches: the window checks and the overlap refusal.
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>
 *
 * @spec openspec/specs/scheduled-switch/spec.md
 */

declare(strict_types=1);

namespace OCA\Thematiq\Tests\Unit\Service;

use OCA\Thematiq\Service\Exception\ScheduledSwitchException;
use OCA\Thematiq\Service\PlannedSwitches;
use OCA\Thematiq\Service\ScheduledSwitchStore;
use OCA\Thematiq\Service\SwitchWindow;
use OCP\IConfig;
use OCP\IL10N;
use PHPUnit\Framework\Attributes\CoversClass;
use PHPUnit\Framework\Attributes\UsesClass;
use PHPUnit\Framework\TestCase;

/**
 * Pins the refusals of a planned window.
 */
#[CoversClass(\OCA\Thematiq\Service\PlannedSwitches::class)]
#[UsesClass(\OCA\Thematiq\Service\ScheduledSwitchStore::class)]
#[UsesClass(\OCA\Thematiq\Service\SwitchWindow::class)]
#[UsesClass(\OCA\Thematiq\Service\Exception\ScheduledSwitchException::class)]
final class PlannedSwitchesTest extends TestCase {

	/**
	 * The language, answering each text as it is.
	 *
	 * @return IL10N
	 */
	private function l10n(): IL10N {
		$l = $this->createMock(type: IL10N::class);
		$l->method('t')->willReturnArgument(0);

		return $l;
	}//end l10n()

	/**
	 * The planned switches over a real store.
	 *
	 * @return PlannedSwitches
	 */
	private function planned(): PlannedSwitches {
		return new PlannedSwitches(store: new ScheduledSwitchStore(config: $this->createMock(type: IConfig::class)), l10n: $this->l10n());
	}//end planned()

	/**
	 * The exception a window raises.
	 *
	 * @param SwitchWindow $window The window.
	 * @param int $now The current time.
	 *
	 * @return ScheduledSwitchException
	 */
	private function refusal(SwitchWindow $window, int $now): ScheduledSwitchException {
		try {
			$this->planned()->window(window: $window, now: $now);
		} catch (ScheduledSwitchException $e) {
			return $e;
		}

		$this->fail(message: 'The window was accepted.');
	}//end refusal()

	/**
	 * An end that is given but does not parse is refused at the end field.
	 *
	 * @return void
	 */
	public function testAnUnparsableEndIsRefusedAtTheEnd(): void {
		$e = $this->refusal(window: new SwitchWindow(startAt: '2030-01-01T10:00:00Z', endAt: 'tomorrow'), now: 0);

		$this->assertSame(expected: 'endAt', actual: $e->getField());
		$this->assertSame(expected: 'Enter the start and end as a date and a time.', actual: $e->getMessage());
	}//end testAnUnparsableEndIsRefusedAtTheEnd()

	/**
	 * A window that starts this minute but already ended is refused at the end field.
	 *
	 * @return void
	 */
	public function testAnEndThatHasPassedIsRefused(): void {
		$minute = strtotime('2030-01-01T10:00:00Z');
		$e = $this->refusal(window: new SwitchWindow(startAt: '2030-01-01T10:00:00Z', endAt: '2030-01-01T10:00:10Z'), now: ($minute + 30));

		$this->assertSame(expected: 'endAt', actual: $e->getField());
		$this->assertSame(expected: 'The end must be in the future.', actual: $e->getMessage());
	}//end testAnEndThatHasPassedIsRefused()

	/**
	 * Without a name lookup an overlapping switch is named by its set id, and nothing is saved.
	 *
	 * @return void
	 */
	public function testAnOverlapWithoutANameLookupNamesTheSetId(): void {
		$store = $this->createMock(type: ScheduledSwitchStore::class);
		$store->method('all')->willReturn([['tokenSet' => 'utrecht']]);
		$store->method('findOverlap')->willReturn(['tokenSet' => 'utrecht']);
		$store->expects($this->never())->method('save');

		$this->expectException(exception: ScheduledSwitchException::class);
		$this->expectExceptionMessage(message: 'This window overlaps the planned switch to utrecht. Change the times or cancel that switch first.');

		(new PlannedSwitches(store: $store, l10n: $this->l10n()))->add(entry: ['tokenSet' => 'amsterdam']);
	}//end testAnOverlapWithoutANameLookupNamesTheSetId()
}//end class
