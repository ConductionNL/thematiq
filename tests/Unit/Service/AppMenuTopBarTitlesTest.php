<?php

/**
 * Unit tests for CssBlockReader, which reads the top-level rule blocks and their
 * custom properties from built theme CSS.
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V.
 *
 * @spec openspec/specs/apps-menu-settings/spec.md
 */

declare(strict_types=1);

namespace OCA\Thematiq\Tests\Unit\Service;

use OCA\Thematiq\Service\AppMenuTopBarTitles;
use OCP\IConfig;
use PHPUnit\Framework\TestCase;

/**
 * The stored value wins, the legacy value stands in until the administrator chooses.
 */
class AppMenuTopBarTitlesTest extends TestCase {

	/**
	 * App values by key, standing in for the configuration.
	 *
	 * @var array<string, string>
	 */
	private array $values = [];

	/**
	 * Build the service over an array-backed configuration.
	 *
	 * @return AppMenuTopBarTitles
	 */
	private function service(): AppMenuTopBarTitles {
		$config = $this->createStub(IConfig::class);
		$config->method('getAppValue')->willReturnCallback(
			fn (string $app, string $key, string $default = ''): string => ($this->values[$key] ?? $default)
		);
		$config->method('setAppValue')->willReturnCallback(
			function (string $app, string $key, string $value): void {
				$this->values[$key] = $value;
			}
		);
		$config->method('deleteAppValue')->willReturnCallback(
			function (string $app, string $key): void {
				unset($this->values[$key]);
			}
		);

		return new AppMenuTopBarTitles($config);
	}//end service()

	/**
	 * With nothing stored the titles are off; the legacy '1' turns them on; the stored value wins.
	 *
	 * @return void
	 */
	public function testIsOnPrefersStoredThenLegacyThenOff(): void {
		$service = $this->service();
		$this->assertFalse($service->isOn());

		$this->values['show_menu_labels'] = '1';
		$this->assertTrue($service->isOn());

		$service->set(false);
		$this->assertFalse($service->isOn());
		$this->assertFalse($service->stored());
	}//end testIsOnPrefersStoredThenLegacyThenOff()

	/**
	 * Only a stored boolean counts as stored.
	 *
	 * @return void
	 */
	public function testStoredIgnoresNonBooleans(): void {
		$service = $this->service();
		$this->assertNull($service->stored());

		$this->values['menu.topBarTitles'] = '"yes"';
		$this->assertNull($service->stored());

		$service->set(true);
		$this->assertSame('true', $this->values['menu.topBarTitles']);
		$this->assertTrue($service->stored());
	}//end testStoredIgnoresNonBooleans()

	/**
	 * The legacy value reads '1' and '0', anything else as none.
	 *
	 * @return void
	 */
	public function testLegacyReadsOneAndZero(): void {
		$service = $this->service();
		$this->assertNull($service->legacy());

		$this->values['show_menu_labels'] = '0';
		$this->assertFalse($service->legacy());

		$this->values['show_menu_labels'] = 'x';
		$this->assertNull($service->legacy());
	}//end testLegacyReadsOneAndZero()

	/**
	 * The legacy default shows only while nothing is stored.
	 *
	 * @return void
	 */
	public function testLegacyDefaultOnlyWhileNothingStored(): void {
		$service = $this->service();
		$this->assertSame([], $service->legacyDefault());

		$this->values['show_menu_labels'] = '1';
		$this->assertSame(['topBarTitles' => true], $service->legacyDefault());

		$service->set(false);
		$this->assertSame([], $service->legacyDefault());
	}//end testLegacyDefaultOnlyWhileNothingStored()

	/**
	 * Saving topBarTitles removes the legacy value; saving other keys leaves it.
	 *
	 * @return void
	 */
	public function testForgetLegacyOnceChosen(): void {
		$service = $this->service();
		$this->values['show_menu_labels'] = '1';

		$service->forgetLegacyOnceChosen(['other' => true]);
		$this->assertArrayHasKey('show_menu_labels', $this->values);

		$service->forgetLegacyOnceChosen(['topBarTitles' => false]);
		$this->assertArrayNotHasKey('show_menu_labels', $this->values);
	}//end testForgetLegacyOnceChosen()

	/**
	 * The workplace menu needs the workplace sheet and a style other than classic.
	 *
	 * @return void
	 */
	public function testWorkplaceMenu(): void {
		$service = $this->service();
		$this->assertFalse($service->workplaceMenu(['other']));
		$this->assertTrue($service->workplaceMenu(['header-workplace']));

		$this->values['menu.style'] = '"classic"';
		$this->assertFalse($service->workplaceMenu(['header-workplace']));
	}//end testWorkplaceMenu()
}//end class
