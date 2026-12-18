<?php

/**
 * Unit tests for LoginWidgetWindow: how a configured date or moment is read.
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V.
 *
 * @spec openspec/changes/login-widget-grid/specs/login-widget-grid/spec.md
 */

declare(strict_types=1);

namespace OCA\Thematiq\Tests\Unit\Service;

use DateTimeImmutable;
use OCA\Thematiq\Service\LoginWidgetWindow;
use PHPUnit\Framework\Attributes\CoversClass;
use PHPUnit\Framework\TestCase;

/**
 * A bare date covers its whole day; anything that is not a real date is neither past nor future.
 */
#[CoversClass(LoginWidgetWindow::class)]
class LoginWidgetWindowTest extends TestCase {

	/**
	 * A bare date ends at its last second and starts at midnight.
	 *
	 * @return void
	 */
	public function testABareDateCoversTheWholeDay(): void {
		$noon = new DateTimeImmutable('2026-12-24 12:00:00');

		$this->assertFalse(condition: LoginWidgetWindow::isPast(value: '2026-12-24', now: $noon));
		$this->assertFalse(condition: LoginWidgetWindow::isFuture(value: '2026-12-24', now: $noon));
		$this->assertTrue(condition: LoginWidgetWindow::isPast(value: '2026-12-23', now: $noon));
		$this->assertTrue(condition: LoginWidgetWindow::isFuture(value: '2026-12-25', now: $noon));
		$this->assertTrue(condition: LoginWidgetWindow::isPast(value: '2026-12-24T11:59:00', now: $noon));
	}//end testABareDateCoversTheWholeDay()

	/**
	 * A value shaped like a date that is not a real one, or not a date at all, is neither past nor future.
	 *
	 * @return void
	 */
	public function testAnImpossibleOrMalformedDateIsIgnored(): void {
		$now = new DateTimeImmutable('2026-12-24 12:00:00');

		foreach (['2027-13-45', '2020-99-99', 'yesterday', 20201224, null] as $value) {
			$this->assertFalse(condition: LoginWidgetWindow::isPast(value: $value, now: $now), message: var_export($value, true));
			$this->assertFalse(condition: LoginWidgetWindow::isFuture(value: $value, now: $now), message: var_export($value, true));
		}
	}//end testAnImpossibleOrMalformedDateIsIgnored()
}//end class
