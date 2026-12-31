<?php

/**
 * Tests for AppMenuSettings and AppMenuExternalApp.
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V.
 *
 * @category  Tests
 * @package   OCA\Thematiq
 * @author    Conduction <info@conduction.nl>
 * @copyright 2026 Conduction B.V.
 * @license   EUPL-1.2 https://joinup.ec.europa.eu/collection/eupl/eupl-text-eupl-12
 * @link      https://github.com/ConductionNL/thematiq
 *
 * @spec openspec/specs/apps-menu-settings/spec.md
 */

declare(strict_types=1);

namespace OCA\Thematiq\Tests\Unit\Service;

use InvalidArgumentException;
use OCA\Thematiq\Service\AppMenuExternalApp;
use OCA\Thematiq\Service\AppMenuSettings;
use OCP\IConfig;
use PHPUnit\Framework\TestCase;

/**
 * Over an in-memory app and user config.
 *
 * @spec openspec/specs/apps-menu-settings/spec.md
 */
final class AppMenuSettingsTest extends TestCase {

	/**
	 * The app values, by key.
	 *
	 * @var array<string, string>
	 */
	private array $app = [];

	/**
	 * The user values, by user and key.
	 *
	 * @var array<string, array<string, string>>
	 */
	private array $user = [];

	/**
	 * The service over the two stores.
	 *
	 * @return AppMenuSettings
	 */
	private function settings(): AppMenuSettings {
		$config = $this->createMock(type: IConfig::class);
		$config->method('getAppValue')->willReturnCallback(fn (string $app, string $key, $default = '') => ($this->app[$key] ?? $default));
		$config->method('setAppValue')->willReturnCallback(function (string $app, string $key, $value): void {
			$this->app[$key] = (string)$value;
		});
		$config->method('deleteAppValue')->willReturnCallback(function (string $app, string $key): void {
			unset($this->app[$key]);
		});
		$config->method('getUserValue')->willReturnCallback(
			fn (string $user, string $app, string $key, $default = '') => ($this->user[$user][$key] ?? $default)
		);
		$config->method('setUserValue')->willReturnCallback(function (string $user, string $app, string $key, $value): void {
			$this->user[$user][$key] = (string)$value;
		});
		$config->method('deleteUserValue')->willReturnCallback(function (string $user, string $app, string $key): void {
			unset($this->user[$user][$key]);
		});

		return new AppMenuSettings(config: $config);
	}//end settings()

	/**
	 * An external app as sent.
	 *
	 * @param string $id The id.
	 * @param string $url The address.
	 *
	 * @return array<string, mixed>
	 */
	private static function app(string $id, string $url = 'https://intranet.example.org'): array {
		return ['id' => $id, 'title' => 'Intranet', 'payoff' => 'News', 'url' => $url, 'icon' => ['library' => 'news'], 'visible' => true, 'order' => 0];
	}//end app()

	/**
	 * Scenario: the person's personal keys win; everything else is the administrator's; the
	 * person's external apps follow the administrator's.
	 *
	 * @return void
	 *
	 * @spec openspec/specs/apps-menu-settings/spec.md#requirement-menu-settings-are-admin-defaults-with-per-user-overrides
	 * @spec openspec/specs/apps-menu-settings/spec.md#scenario-a-persons-pins-win-the-theming-is-the-administrators
	 */
	public function testThePersonsOwnKeysWinAndTheirAppsFollowTheAdministrators(): void {
		$settings = $this->settings();
		$settings->saveDefaults(
			values: ['columns' => 3, 'shape' => 'square', 'order' => ['deck', 'files'], 'pinned' => ['files'], 'externalApps' => [self::app(id: 'adm')]],
			known: ['deck', 'files']
		);
		$settings->saveOverrides(userId: 'anna', values: ['pinned' => ['deck'], 'externalApps' => [self::app(id: 'own')]], known: ['deck', 'files']);

		$anna = $settings->effective(userId: 'anna');
		$this->assertSame(expected: 3, actual: $anna['columns']);
		$this->assertSame(expected: 'square', actual: $anna['shape']);
		$this->assertSame(expected: ['deck', 'files'], actual: $anna['order']);
		$this->assertSame(expected: ['deck'], actual: $anna['pinned']);
		$apps = array_map(static fn (array $app): array => [$app['id'], $app['own']], $anna['externalApps']);
		$this->assertSame(expected: [['adm', false], ['own', true]], actual: $apps);
		$this->assertSame(expected: '3', actual: $this->app['menu.columns']);

		$bob = $settings->effective(userId: 'bob');
		$this->assertSame(expected: ['files'], actual: $bob['pinned']);
		$this->assertCount(expectedCount: 1, haystack: $bob['externalApps']);
		$this->app = [];
		$this->assertSame(expected: 4, actual: $this->settings()->effective(userId: null)['columns']);
	}//end testThePersonsOwnKeysWinAndTheirAppsFollowTheAdministrators()

	/**
	 * Scenario: a stored value that no longer passes its rule is left out, for the administrator's
	 * keys and for a person's, and a valid one beside it stays.
	 *
	 * @return void
	 *
	 * @spec openspec/specs/apps-menu-settings/spec.md#requirement-menu-settings-are-admin-defaults-with-per-user-overrides
	 */
	public function testAStoredValueThatFailsItsRuleIsLeftOut(): void {
		$settings = $this->settings();
		$this->app['menu.columns'] = '9';
		$this->app['menu.shape'] = '"square"';
		$this->user['anna']['menu.columns'] = '9';
		$this->user['anna']['menu.pinned'] = '["deck"]';

		$defaults = $settings->defaults();
		$this->assertArrayNotHasKey(key: 'columns', array: $defaults);
		$this->assertSame(expected: 'square', actual: $defaults['shape']);

		$overrides = $settings->overrides(userId: 'anna');
		$this->assertArrayNotHasKey(key: 'columns', array: $overrides);
		$this->assertSame(expected: ['deck'], actual: $overrides['pinned']);
	}//end testAStoredValueThatFailsItsRuleIsLeftOut()

	/**
	 * Scenario: a person may not set a theming or configuration key, nor a value outside its rule.
	 *
	 * @return void
	 *
	 * @spec openspec/specs/apps-menu-settings/spec.md#requirement-menu-settings-are-checked-before-they-are-stored
	 */
	public function testAPersonMaySetOnlyTheirOwnKeys(): void {
		$settings = $this->settings();
		foreach (['columns', 'style', 'shape', 'tiles'] as $key) {
			try {
				$settings->saveOverrides(userId: 'anna', values: ['pinned' => ['deck'], $key => AppMenuSettings::DEFAULTS[$key]], known: ['deck']);
				$this->fail(message: 'accepted ' . $key);
			} catch (InvalidArgumentException $e) {
				$this->assertSame(expected: $key, actual: $e->getMessage());
			}
		}

		$this->assertSame(expected: [], actual: $this->user);
	}//end testAPersonMaySetOnlyTheirOwnKeys()

	/**
	 * Scenario: a value that is not allowed refuses the whole save.
	 *
	 * @return void
	 *
	 * @spec openspec/specs/apps-menu-settings/spec.md#requirement-menu-settings-are-checked-before-they-are-stored
	 */
	public function testAValueThatIsNotAllowedRefusesTheSave(): void {
		$settings = $this->settings();
		$refused = [
			['columns' => 6],
			['rows' => 0],
			['rowsAboveFold' => 'two'],
			['style' => 'fancy'],
			['iconSize' => 'medium'],
			['iconColour' => 'red'],
			['tiles' => 'yes'],
			['hidden' => 'deck'],
			['externalApps' => [self::app(id: 'a', url: 'http://intranet.example.org')]],
			['colour' => 'red'],
		];
		foreach ($refused as $values) {
			try {
				$settings->saveDefaults(values: ['shape' => 'square'] + $values, known: ['deck']);
				$this->fail(message: 'accepted ' . json_encode($values));
			} catch (InvalidArgumentException $e) {
				$this->assertSame(expected: (string)array_key_first($values), actual: $e->getMessage());
			}
		}

		$this->assertSame(expected: [], actual: $this->app);
	}//end testAValueThatIsNotAllowedRefusesTheSave()

	/**
	 * Unknown entries are dropped from the lists, at most five pins stay, and the order of the
	 * time before the settings is still read.
	 *
	 * @return void
	 *
	 * @spec openspec/specs/apps-menu-settings/spec.md#requirement-menu-settings-are-checked-before-they-are-stored
	 */
	public function testListsKeepKnownEntriesAndTheOldOrderIsRead(): void {
		$settings = $this->settings();
		$stored = $settings->saveOverrides(
			userId: 'anna',
			values: ['pinned' => ['a', 'b', 'nope', 'c', 'd', 'e', 'f'], 'hidden' => ['b', 'admin_audit']],
			known: ['a', 'b', 'c', 'd', 'e', 'f']
		);
		$this->assertSame(expected: ['a', 'b', 'c', 'd', 'e'], actual: $stored['pinned']);
		$this->assertSame(expected: ['b'], actual: $stored['hidden']);

		$this->user['bob']['app_menu_order'] = '["deck","files"]';
		$this->assertSame(expected: ['deck', 'files'], actual: $settings->effective(userId: 'bob')['order']);
	}//end testListsKeepKnownEntriesAndTheOldOrderIsRead()

	/**
	 * Scenario: the administrator's apps behind More are read from `menu.folded`, a person may not set them.
	 *
	 * @return void
	 *
	 * @spec openspec/specs/apps-menu-settings/spec.md#requirement-named-apps-sit-behind-more
	 */
	public function testFoldedAppsAreTheAdministratorsList(): void {
		$settings = $this->settings();
		$this->assertSame(expected: [], actual: $settings->effective(userId: null)['folded']);

		$this->app['menu.folded'] = '["deck","decidiq"]';
		$this->assertSame(expected: ['deck', 'decidiq'], actual: $settings->effective(userId: 'anna')['folded']);

		$this->expectException(\InvalidArgumentException::class);
		$settings->saveOverrides(userId: 'anna', values: ['folded' => ['deck']], known: ['deck']);
	}//end testFoldedAppsAreTheAdministratorsList()

	/**
	 * Scenario: reset clears the person's keys, or for an administrator the defaults.
	 *
	 * @return void
	 *
	 * @spec openspec/specs/apps-menu-settings/spec.md#requirement-reset-to-default
	 * @spec openspec/specs/apps-menu-settings/spec.md#scenario-a-person-resets-their-menu-items
	 */
	public function testResetClearsTheScope(): void {
		$settings = $this->settings();
		$settings->saveDefaults(values: ['columns' => 3, 'pinned' => ['deck']], known: ['deck']);
		$settings->saveOverrides(userId: 'anna', values: ['pinned' => []], known: ['deck']);
		$this->user['anna']['app_menu_order'] = '["deck"]';

		$settings->resetOverrides(userId: 'anna');
		$this->assertSame(expected: [], actual: $this->user['anna']);
		$this->assertSame(expected: ['deck'], actual: $settings->effective(userId: 'anna')['pinned']);

		$settings->resetDefaults();
		$this->assertSame(expected: [], actual: $this->app);
		$this->assertSame(expected: 4, actual: $settings->effective(userId: 'anna')['columns']);
	}//end testResetClearsTheScope()

	/**
	 * Both create switches ship on, are personal keys, and a person's value wins over the
	 * administrator's: Anna turns the Create row back on, Bob keeps the administrator's off.
	 *
	 * @return void
	 *
	 * @spec openspec/specs/apps-menu-settings/spec.md#requirement-the-create-button-and-the-create-row-switch-on-and-off-independently-req-tqqt-001
	 * @spec openspec/specs/apps-menu-settings/spec.md#scenario-a-person-turns-the-create-row-back-on
	 * @spec openspec/specs/apps-menu-settings/spec.md#scenario-a-persons-switch-wins-over-the-administrators-default
	 */
	public function testAPersonsCreateSwitchesWinOverTheAdministrators(): void {
		$settings = $this->settings();
		$shipped = $settings->effective(userId: 'bob');
		$this->assertTrue(condition: $shipped['showCreateButton']);
		$this->assertTrue(condition: $shipped['showCreateRow']);
		$this->assertArrayNotHasKey(key: 'showCreateActions', array: $shipped);

		$settings->saveDefaults(values: ['showCreateRow' => false, 'showCreateButton' => false], known: []);
		$stored = $settings->saveOverrides(userId: 'anna', values: ['showCreateRow' => true, 'showCreateButton' => 'true'], known: []);
		$this->assertSame(expected: ['showCreateRow' => true, 'showCreateButton' => true], actual: $stored);

		$anna = $settings->effective(userId: 'anna');
		$bob = $settings->effective(userId: 'bob');
		$this->assertTrue(condition: $anna['showCreateRow']);
		$this->assertTrue(condition: $anna['showCreateButton']);
		$this->assertFalse(condition: $bob['showCreateRow']);
		$this->assertFalse(condition: $bob['showCreateButton']);

		// Null follows the administrator again; reset clears both with the other personal keys.
		$settings->saveOverrides(userId: 'anna', values: ['showCreateButton' => null], known: []);
		$this->assertFalse(condition: $settings->effective(userId: 'anna')['showCreateButton']);
		$this->assertTrue(condition: $settings->effective(userId: 'anna')['showCreateRow']);
		$settings->resetOverrides(userId: 'anna');
		$this->assertFalse(condition: $settings->effective(userId: 'anna')['showCreateRow']);
		$this->assertSame(expected: [], actual: $this->user['anna']);

		// A person may not send the former key.
		$this->expectException(exception: InvalidArgumentException::class);
		$settings->saveOverrides(userId: 'anna', values: ['showCreateActions' => true], known: []);
	}//end testAPersonsCreateSwitchesWinOverTheAdministrators()

	/**
	 * The contacts menu switch ships on, is a personal key, and a person's value wins over the
	 * administrator's: the administrator switches it off, Anna switches it on for herself, Bob keeps
	 * the administrator's off; null and reset follow the administrator again.
	 *
	 * @return void
	 *
	 * @spec openspec/specs/apps-menu-settings/spec.md#requirement-the-contacts-menu-in-the-top-bar-switches-off-for-a-person-req-tqcm-001
	 */
	public function testAPersonsContactsMenuSwitchWinsOverTheAdministrators(): void {
		$settings = $this->settings();
		$this->assertTrue(condition: $settings->effective(userId: 'bob')['showContactsMenu']);

		$settings->saveDefaults(values: ['showContactsMenu' => false], known: []);
		$stored = $settings->saveOverrides(userId: 'anna', values: ['showContactsMenu' => 'true'], known: []);
		$this->assertSame(expected: ['showContactsMenu' => true], actual: $stored);
		$this->assertTrue(condition: $settings->effective(userId: 'anna')['showContactsMenu']);
		$this->assertFalse(condition: $settings->effective(userId: 'bob')['showContactsMenu']);

		$settings->saveOverrides(userId: 'anna', values: ['showContactsMenu' => null], known: []);
		$this->assertFalse(condition: $settings->effective(userId: 'anna')['showContactsMenu']);
		$settings->saveOverrides(userId: 'anna', values: ['showContactsMenu' => true], known: []);
		$settings->resetOverrides(userId: 'anna');
		$this->assertFalse(condition: $settings->effective(userId: 'anna')['showContactsMenu']);
		$this->assertSame(expected: [], actual: $this->user['anna']);

		// Only true or false.
		$this->expectException(exception: InvalidArgumentException::class);
		$settings->saveOverrides(userId: 'anna', values: ['showContactsMenu' => 'sometimes'], known: []);
	}//end testAPersonsContactsMenuSwitchWinsOverTheAdministrators()

	/**
	 * Scenario: an administrator who switched create actions off keeps both off. The move runs
	 * once, keeps a new key that is already stored, and removes the old one; reset removes it too.
	 *
	 * @return void
	 *
	 * @spec openspec/specs/apps-menu-settings/spec.md#requirement-the-former-create-switch-moves-into-the-two-new-switches-req-tqqt-002
	 */
	public function testTheFormerCreateSwitchMovesIntoBothNewSwitches(): void {
		$settings = $this->settings();
		$this->assertFalse(condition: $settings->moveFormerCreateSwitch());

		$this->app['menu.showCreateActions'] = 'false';
		$this->assertTrue(condition: $settings->moveFormerCreateSwitch());
		$this->assertSame(expected: ['menu.showCreateButton' => 'false', 'menu.showCreateRow' => 'false'], actual: $this->app);
		$this->assertFalse(condition: $settings->effective(userId: 'bob')['showCreateRow']);
		$this->assertFalse(condition: $settings->moveFormerCreateSwitch());

		$this->app = ['menu.showCreateActions' => 'false', 'menu.showCreateRow' => 'true'];
		$settings->moveFormerCreateSwitch();
		$this->assertSame(expected: ['menu.showCreateRow' => 'true', 'menu.showCreateButton' => 'false'], actual: $this->app);

		$this->app = ['menu.showCreateActions' => '"nonsense"'];
		$settings->moveFormerCreateSwitch();
		$this->assertSame(expected: [], actual: $this->app);

		$this->app = ['menu.showCreateActions' => 'false', 'menu.columns' => '3'];
		$settings->resetDefaults();
		$this->assertSame(expected: [], actual: $this->app);
	}//end testTheFormerCreateSwitchMovesIntoBothNewSwitches()

	/**
	 * Scenario: the old key on a save sets both, and is never stored; a new key sent beside it wins.
	 *
	 * @return void
	 *
	 * @spec openspec/specs/apps-menu-settings/spec.md#requirement-the-former-create-switch-moves-into-the-two-new-switches-req-tqqt-002
	 */
	public function testTheFormerCreateSwitchOnASaveSetsBoth(): void {
		$settings = $this->settings();
		$stored = $settings->saveDefaults(values: ['showCreateActions' => false], known: []);
		$this->assertSame(expected: ['showCreateButton' => false, 'showCreateRow' => false], actual: $stored);
		$this->assertSame(expected: ['menu.showCreateButton' => 'false', 'menu.showCreateRow' => 'false'], actual: $this->app);

		$settings->saveDefaults(values: ['showCreateActions' => false, 'showCreateRow' => true], known: []);
		$this->assertSame(expected: 'true', actual: $this->app['menu.showCreateRow']);
		$this->assertSame(expected: 'false', actual: $this->app['menu.showCreateButton']);
		$this->assertArrayNotHasKey(key: 'menu.showCreateActions', array: $this->app);
		$this->assertSame(
			expected: ['showCreateRow' => true, 'columns' => 3],
			actual: AppMenuSettings::withoutFormerCreateSwitch(values: ['showCreateRow' => true, 'columns' => 3])
		);
	}//end testTheFormerCreateSwitchOnASaveSetsBoth()

	/**
	 * Scenario: an external app needs a title, an https address with a host and a known icon.
	 *
	 * @return void
	 *
	 * @spec openspec/specs/apps-menu-settings/spec.md#requirement-external-apps-are-checked-on-the-server
	 */
	public function testAnExternalAppIsChecked(): void {
		$this->assertNotNull(actual: AppMenuExternalApp::clean(app: self::app(id: 'ok'), index: 0));
		foreach (['http://x.org', 'javascript:alert(1)', 'https://', 'https://user:pw@x.org', 'https://x.org/a b', '//x.org'] as $url) {
			$this->assertNull(actual: AppMenuExternalApp::clean(app: self::app(id: 'a', url: $url), index: 0), message: $url);
		}

		foreach (['http://localhost:8078', 'http://127.0.0.1/wiki', 'http://[::1]:8077/'] as $url) {
			$this->assertNotNull(actual: AppMenuExternalApp::clean(app: self::app(id: 'a', url: $url), index: 0), message: $url);
		}

		$this->assertNull(actual: AppMenuExternalApp::clean(app: self::app(id: 'a', url: 'http://10.0.0.1/'), index: 0));
		$this->assertNotNull(actual: AppMenuExternalApp::clean(app: ['icon' => ['library' => 'openproject-boards']] + self::app(id: 'a'), index: 0));
		$this->assertNull(actual: AppMenuExternalApp::clean(app: ['title' => ''] + self::app(id: 'a'), index: 0));
		$this->assertNull(actual: AppMenuExternalApp::clean(app: ['title' => '<b>x</b>'] + self::app(id: 'a'), index: 0));
		$this->assertNull(actual: AppMenuExternalApp::clean(app: ['icon' => ['library' => 'rocket']] + self::app(id: 'a'), index: 0));
		$this->assertNull(actual: AppMenuExternalApp::clean(app: ['icon' => ['upload' => '../x']] + self::app(id: 'a'), index: 0));
		$this->assertNotNull(actual: AppMenuExternalApp::clean(app: ['icon' => ['upload' => str_repeat('a', 32)]] + self::app(id: 'a'), index: 0));

		$made = AppMenuExternalApp::clean(app: ['id' => ''] + self::app(id: 'x'), index: 3);
		$this->assertMatchesRegularExpression(pattern: '/^[a-f0-9]{12}$/', string: (string)$made['id']);
		$this->assertNull(actual: AppMenuExternalApp::cleanList(apps: [self::app(id: 'same'), self::app(id: 'same')]));
		$this->assertSame(expected: 'external-ok', actual: AppMenuExternalApp::key(app: ['id' => 'ok']));
	}//end testAnExternalAppIsChecked()

	/**
	 * Show titles ships on and Show titles in the top bar off; the administrator's value wins; both
	 * are switches, and neither is a person's key.
	 *
	 * @spec openspec/specs/apps-menu-settings/spec.md#requirement-show-titles-is-a-theming-choice-of-the-administrator-req-tqmt-001
	 * @spec openspec/specs/apps-menu-settings/spec.md#requirement-show-titles-in-the-top-bar-is-a-theming-choice-of-the-administrator-req-tqmt-005
	 * @spec openspec/specs/apps-menu-settings/spec.md#scenario-a-value-that-is-not-a-switch-is-refused
	 *
	 * @return void
	 * @spec openspec/specs/menu-labels/spec.md#scenario-default-value-when-not-configured
	 */
	public function testTitlesAndTopBarTitlesAreTheAdministratorsSwitches(): void {
		$shipped = $this->settings()->effective(userId: 'anna');
		$this->assertTrue(condition: $shipped['titles']);
		$this->assertFalse(condition: $shipped['topBarTitles']);

		$this->settings()->saveDefaults(values: ['titles' => false, 'topBarTitles' => true], known: []);
		$this->assertSame(expected: 'false', actual: $this->app['menu.titles']);
		$this->assertSame(expected: 'true', actual: $this->app['menu.topBarTitles']);
		$effective = $this->settings()->effective(userId: 'anna');
		$this->assertFalse(condition: $effective['titles']);
		$this->assertTrue(condition: $effective['topBarTitles']);

		foreach (['titles', 'topBarTitles'] as $key) {
			try {
				$this->settings()->saveOverrides(userId: 'anna', values: [$key => true], known: []);
				$this->fail(message: $key . ' is not a person\'s key');
			} catch (InvalidArgumentException $e) {
				$this->assertSame(expected: $key, actual: $e->getMessage());
			}

			try {
				$this->settings()->saveDefaults(values: [$key => 'yes'], known: []);
				$this->fail(message: $key . ' takes true or false only');
			} catch (InvalidArgumentException $e) {
				$this->assertStringContainsString(needle: $key, haystack: $e->getMessage());
			}
		}

		$this->settings()->saveDefaults(values: ['titles' => null], known: []);
		$this->assertArrayNotHasKey(key: 'menu.titles', array: $this->app);
		$this->assertTrue(condition: $this->settings()->effective(userId: null)['titles']);
	}//end testTitlesAndTopBarTitlesAreTheAdministratorsSwitches()

	/**
	 * Until the repair step moved it, the older `show_menu_labels` stands in for Show titles in the
	 * top bar; a stored `menu.topBarTitles` wins; a save of the key and a reset for everyone remove
	 * the older value.
	 *
	 * @spec openspec/specs/apps-menu-settings/spec.md#requirement-show-titles-in-the-top-bar-is-a-theming-choice-of-the-administrator-req-tqmt-005
	 *
	 * @return void
	 */
	public function testTheOlderMenuLabelsOptionStandsInForTopBarTitles(): void {
		$this->app['show_menu_labels'] = '1';
		$this->assertTrue(condition: $this->settings()->effective(userId: null)['topBarTitles']);
		$this->assertSame(expected: ['topBarTitles' => true], actual: $this->settings()->defaults());

		$this->app['menu.topBarTitles'] = 'false';
		$this->assertFalse(condition: $this->settings()->effective(userId: null)['topBarTitles']);

		$this->settings()->saveDefaults(values: ['topBarTitles' => true], known: []);
		$this->assertArrayNotHasKey(key: 'show_menu_labels', array: $this->app);

		$this->app['show_menu_labels'] = '1';
		$this->settings()->resetDefaults();
		$this->assertArrayNotHasKey(key: 'show_menu_labels', array: $this->app);
		$this->assertArrayNotHasKey(key: 'menu.topBarTitles', array: $this->app);
		$this->assertFalse(condition: $this->settings()->effective(userId: null)['topBarTitles']);
	}//end testTheOlderMenuLabelsOptionStandsInForTopBarTitles()
}//end class
