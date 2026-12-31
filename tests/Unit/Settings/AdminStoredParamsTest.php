<?php

/**
 * Unit tests for AdminStoredParams, the stored values the admin form shows.
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V.
 *
 * @spec openspec/specs/admin-settings/spec.md
 */

declare(strict_types=1);

namespace OCA\Thematiq\Tests\Unit\Settings;

use OCA\Thematiq\Kernel\Contracts\EnvironmentConfig;
use OCA\Thematiq\Settings\AdminStoredParams;
use OCP\IConfig;
use PHPUnit\Framework\TestCase;

/**
 * The form reads the layout choices, the menu switches, the theming values and the environment as stored.
 */
class AdminStoredParamsTest extends TestCase {

	/**
	 * In-memory app config, keyed by `<app>/<key>`.
	 *
	 * @var array<string, string>
	 */
	private array $store = [];

	/**
	 * The environment config.php declares.
	 *
	 * @var string
	 */
	private string $environment = '';

	/**
	 * Build the reader with a config double over $store.
	 *
	 * @return AdminStoredParams
	 */
	private function make(): AdminStoredParams {
		$config = $this->createMock(type: IConfig::class);
		$config->method('getAppValue')->willReturnCallback(
			fn (string $app, string $key, $default = '') => ($this->store[$app . '/' . $key] ?? $default)
		);
		$config->method('getSystemValueString')->willReturnMap(
			[[EnvironmentConfig::CONFIG_KEY, '', $this->environment]]
		);

		return new AdminStoredParams(config: $config);
	}//end make()

	/**
	 * A fresh install: layout choices are empty, the menu style falls back, every switch is on.
	 *
	 * @return void
	 */
	public function testLayoutDefaults(): void {
		$params = $this->make()->layout();

		$this->assertSame(expected: '', actual: $params['workplaceLayout']);
		$this->assertSame(expected: '', actual: $params['headerStyle']);
		$this->assertSame(expected: 'workplace', actual: $params['menuStyle']);
		$this->assertTrue(condition: $params['showCreateButton']);
		$this->assertTrue(condition: $params['showCreateRow']);
		$this->assertTrue(condition: $params['showContactsMenu']);
	}//end testLayoutDefaults()

	/**
	 * Each stored layout choice reaches its own template parameter.
	 *
	 * @return void
	 */
	public function testLayoutReadsTheStoredChoices(): void {
		$this->store['thematiq/workplace_layout'] = 'bar';
		$this->store['thematiq/navigation_active_style'] = 'rail';
		$this->store['thematiq/menu.style'] = '"grid"';

		$params = $this->make()->layout();

		$this->assertSame(expected: 'bar', actual: $params['workplaceLayout']);
		$this->assertSame(expected: 'rail', actual: $params['navigationActiveStyle']);
		$this->assertSame(expected: 'grid', actual: $params['menuStyle']);
	}//end testLayoutReadsTheStoredChoices()

	/**
	 * An unreadable or empty menu style value gives the fallback.
	 *
	 * @return void
	 */
	public function testMenuStyleFallsBackWhenUnreadable(): void {
		$this->store['thematiq/menu.style'] = '{broken';
		$this->assertSame(expected: 'workplace', actual: $this->make()->layout()['menuStyle']);

		$this->store['thematiq/menu.style'] = '""';
		$this->assertSame(expected: 'workplace', actual: $this->make()->layout()['menuStyle']);
	}//end testMenuStyleFallsBackWhenUnreadable()

	/**
	 * A create switch uses its own value first, then the former single switch, then on.
	 *
	 * @return void
	 */
	public function testCreateSwitchPrefersItsOwnValueThenTheFormerSwitch(): void {
		$this->store['thematiq/menu.showCreateActions'] = 'false';
		$this->store['thematiq/menu.showCreateRow'] = 'true';

		$params = $this->make()->layout();

		$this->assertFalse(condition: $params['showCreateButton']);
		$this->assertTrue(condition: $params['showCreateRow']);
	}//end testCreateSwitchPrefersItsOwnValueThenTheFormerSwitch()

	/**
	 * A stored contacts menu switch is read as stored; an unreadable one reads as on.
	 *
	 * @return void
	 */
	public function testContactsMenuSwitch(): void {
		$this->store['thematiq/menu.showContactsMenu'] = 'false';
		$this->assertFalse(condition: $this->make()->layout()['showContactsMenu']);

		$this->store['thematiq/menu.showContactsMenu'] = 'nonsense';
		$this->assertTrue(condition: $this->make()->layout()['showContactsMenu']);
	}//end testContactsMenuSwitch()

	/**
	 * Nextcloud's theming values come from the theming app, empty when unset.
	 *
	 * @return void
	 */
	public function testCoreValuesReadTheThemingApp(): void {
		$this->store['theming/name'] = 'Baarn';
		$this->store['theming/primary_color'] = '#0066cc';
		$this->store['thematiq/name'] = 'not this one';

		$values = $this->make()->coreValues();

		$this->assertSame(expected: 'Baarn', actual: $values['name']);
		$this->assertSame(expected: '#0066cc', actual: $values['primary_color']);
		$this->assertSame(expected: '', actual: $values['slogan']);
		$this->assertCount(expectedCount: 10, haystack: $values);
	}//end testCoreValuesReadTheThemingApp()

	/**
	 * The environment is trimmed and lowercased, and comes with the command that sets it.
	 *
	 * @return void
	 */
	public function testEnvironmentIsNormalisedAndCarriesTheCommand(): void {
		$this->environment = '  Acceptance ';

		$this->assertSame(
			expected: ['environment' => 'acceptance', 'environmentCommand' => EnvironmentConfig::OCC_SET_COMMAND],
			actual: $this->make()->environment()
		);
	}//end testEnvironmentIsNormalisedAndCarriesTheCommand()
}//end class
