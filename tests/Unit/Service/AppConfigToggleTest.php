<?php

/**
 * Unit tests for the opt-in app config switch.
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V.
 *
 * @spec openspec/specs/theme-gallery/spec.md#requirement-the-gallery-is-opt-in-and-disclosed
 */

declare(strict_types=1);

namespace OCA\Thematiq\Tests\Unit\Service;

use OCA\Thematiq\AppInfo\Application;
use OCA\Thematiq\Service\AppConfigToggle;
use OCP\IConfig;
use PHPUnit\Framework\MockObject\MockObject;
use PHPUnit\Framework\TestCase;

/**
 * The switch is off until an administrator stores the value yes under its own key.
 */
class AppConfigToggleTest extends TestCase {

	/**
	 * The app config double.
	 *
	 * @var IConfig&MockObject
	 */
	private IConfig $config;

	/**
	 * Build the config double.
	 *
	 * @return void
	 */
	protected function setUp(): void {
		$this->config = $this->createMock(IConfig::class);
	}//end setUp()

	/**
	 * Nothing stored reads as off: the lookup defaults to no.
	 *
	 * @return void
	 */
	public function testTheSwitchIsOffUntilSomeoneTurnsItOn(): void {
		$this->config->expects($this->once())
			->method('getAppValue')
			->with(Application::APP_ID, 'gallery_enabled', 'no')
			->willReturnArgument(2);

		$toggle = new AppConfigToggle(config: $this->config, key: 'gallery_enabled');

		$this->assertFalse($toggle->isOn());
	}//end testTheSwitchIsOffUntilSomeoneTurnsItOn()

	/**
	 * Only the exact value yes reads as on.
	 *
	 * @return void
	 */
	public function testOnlyTheValueYesReadsAsOn(): void {
		$this->config->method('getAppValue')->willReturnOnConsecutiveCalls('yes', 'true', '1', 'no', 'YES');

		$toggle = new AppConfigToggle(config: $this->config, key: 'gallery_enabled');

		$this->assertTrue($toggle->isOn());
		$this->assertFalse($toggle->isOn());
		$this->assertFalse($toggle->isOn());
		$this->assertFalse($toggle->isOn());
		$this->assertFalse($toggle->isOn());
	}//end testOnlyTheValueYesReadsAsOn()

	/**
	 * Turning the switch on stores yes under its key, turning it off stores no.
	 *
	 * @return void
	 */
	public function testSetStoresYesOrNoUnderItsOwnKey(): void {
		$stored = [];
		$this->config->method('setAppValue')->willReturnCallback(
			function (string $app, string $key, string $value) use (&$stored): void {
				$stored[] = [$app, $key, $value];
			}
		);

		$toggle = new AppConfigToggle(config: $this->config, key: 'freshness_enabled');
		$toggle->set(enabled: true);
		$toggle->set(enabled: false);

		$this->assertSame(
			expected: [
				[Application::APP_ID, 'freshness_enabled', 'yes'],
				[Application::APP_ID, 'freshness_enabled', 'no'],
			],
			actual: $stored
		);
	}//end testSetStoresYesOrNoUnderItsOwnKey()
}//end class
