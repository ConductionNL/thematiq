<?php

/**
 * Unit tests for AppMenuFormerCreateSwitch, the move of the former create switch
 * into the Create button and Create row switches.
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V.
 *
 * @spec openspec/specs/apps-menu-settings/spec.md#requirement-the-former-create-switch-moves-into-the-two-new-switches-req-tqqt-002
 */

declare(strict_types=1);

namespace OCA\Thematiq\Tests\Unit\Service;

use OCA\Thematiq\Service\AppMenuFormerCreateSwitch;
use OCP\IConfig;
use PHPUnit\Framework\TestCase;

/**
 * The former switch is read as both new switches once, then it is gone.
 */
class AppMenuFormerCreateSwitchTest extends TestCase {

	private const FORMER = 'menu.showCreateActions';

	/**
	 * In-memory app config.
	 *
	 * @var array<string, string>
	 */
	private array $store = [];

	/**
	 * Build the service with a config double over $store.
	 *
	 * @return AppMenuFormerCreateSwitch
	 */
	private function make(): AppMenuFormerCreateSwitch {
		$config = $this->createMock(type: IConfig::class);
		$config->method('getAppValue')->willReturnCallback(
			fn (string $app, string $key, $default = '') => ($this->store[$key] ?? $default)
		);
		$config->method('setAppValue')->willReturnCallback(
			function (string $app, string $key, string $value): void {
				$this->store[$key] = $value;
			}
		);
		$config->method('deleteAppValue')->willReturnCallback(
			function (string $app, string $key): void {
				unset($this->store[$key]);
			}
		);

		return new AppMenuFormerCreateSwitch(config: $config);
	}//end make()

	/**
	 * Nothing stored: nothing moves and nothing is written.
	 *
	 * @return void
	 */
	public function testMoveWithoutStoredValueDoesNothing(): void {
		$this->assertFalse(condition: $this->make()->move());
		$this->assertSame(expected: [], actual: $this->store);
	}//end testMoveWithoutStoredValueDoesNothing()

	/**
	 * A stored false is copied into both switches and the old key is removed.
	 *
	 * @return void
	 */
	public function testMoveCopiesTheValueIntoBothSwitchesAndRemovesTheKey(): void {
		$this->store[self::FORMER] = 'false';

		$this->assertTrue(condition: $this->make()->move());
		$this->assertSame(
			expected: ['menu.showCreateButton' => 'false', 'menu.showCreateRow' => 'false'],
			actual: $this->store
		);
	}//end testMoveCopiesTheValueIntoBothSwitchesAndRemovesTheKey()

	/**
	 * A switch that already has its own value keeps it.
	 *
	 * @return void
	 */
	public function testMoveKeepsASwitchThatIsAlreadyStored(): void {
		$this->store[self::FORMER] = 'false';
		$this->store['menu.showCreateButton'] = 'true';

		$this->assertTrue(condition: $this->make()->move());
		$this->assertSame(expected: 'true', actual: $this->store['menu.showCreateButton']);
		$this->assertSame(expected: 'false', actual: $this->store['menu.showCreateRow']);
		$this->assertArrayNotHasKey(key: self::FORMER, array: $this->store);
	}//end testMoveKeepsASwitchThatIsAlreadyStored()

	/**
	 * A stored value that is not a boolean is removed without a copy.
	 *
	 * @return void
	 */
	public function testMoveRemovesANonBooleanValueWithoutCopying(): void {
		$this->store[self::FORMER] = '"yes"';

		$this->assertTrue(condition: $this->make()->move());
		$this->assertSame(expected: [], actual: $this->store);
	}//end testMoveRemovesANonBooleanValueWithoutCopying()

	/**
	 * Once moved, a second call finds nothing.
	 *
	 * @return void
	 */
	public function testMoveRunsOnlyOnce(): void {
		$this->store[self::FORMER] = 'true';
		$service = $this->make();

		$this->assertTrue(condition: $service->move());
		$this->assertFalse(condition: $service->move());
	}//end testMoveRunsOnlyOnce()

	/**
	 * Values sent without the former key come back unchanged.
	 *
	 * @return void
	 */
	public function testStripLeavesValuesWithoutTheFormerKeyAlone(): void {
		$values = ['showCreateButton' => true];

		$this->assertSame(expected: $values, actual: AppMenuFormerCreateSwitch::strip(values: $values));
	}//end testStripLeavesValuesWithoutTheFormerKeyAlone()

	/**
	 * The former key is read as each switch that was not sent, and a sent one wins.
	 *
	 * @return void
	 */
	public function testStripReadsTheFormerKeyAsTheSwitchesNotSent(): void {
		$stripped = AppMenuFormerCreateSwitch::strip(
			values: ['showCreateActions' => false, 'showCreateRow' => true]
		);

		$this->assertSame(expected: ['showCreateRow' => true, 'showCreateButton' => false], actual: $stripped);
	}//end testStripReadsTheFormerKeyAsTheSwitchesNotSent()
}//end class
