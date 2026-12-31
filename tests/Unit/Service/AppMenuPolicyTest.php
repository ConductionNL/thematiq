<?php

/**
 * Tests for AppMenuPolicy and the personal policy in AppMenuSettings.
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
 * @spec openspec/changes/apps-menu-personal-policy/specs/apps-menu-settings/spec.md
 */

declare(strict_types=1);

namespace OCA\Thematiq\Tests\Unit\Service;

use InvalidArgumentException;
use OCA\Thematiq\Service\AppMenuPolicy;
use OCA\Thematiq\Service\AppMenuSettings;
use OCP\IConfig;
use PHPUnit\Framework\Attributes\DataProvider;
use PHPUnit\Framework\TestCase;

/**
 * Over an in-memory app and user config.
 *
 * @spec openspec/changes/apps-menu-personal-policy/specs/apps-menu-settings/spec.md
 */
final class AppMenuPolicyTest extends TestCase {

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
	 * The entries everyone can see.
	 *
	 * @var array<int, string>
	 */
	private const KNOWN = ['intranet', 'mail', 'calendar', 'files', 'deck', 'talk', 'photos', 'activity'];

	/**
	 * A config over the two stores.
	 *
	 * @return IConfig
	 */
	private function config(): IConfig {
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

		return $config;
	}//end config()

	/**
	 * The settings service.
	 *
	 * @return AppMenuSettings
	 */
	private function settings(): AppMenuSettings {
		return new AppMenuSettings(config: $this->config());
	}//end settings()

	/**
	 * An external app as sent.
	 *
	 * @param string $id The id.
	 *
	 * @return array<string, mixed>
	 */
	private static function app(string $id): array {
		return [
			'id' => $id,
			'title' => 'App ' . $id,
			'payoff' => '',
			'url' => 'https://' . $id . '.example.org',
			'icon' => ['library' => 'news'],
			'visible' => true,
			'order' => 0,
		];
	}//end app()

	/**
	 * Scenario: no policy leaves every personal key free, and a person's pins still win.
	 *
	 * @return void
	 *
	 * @spec openspec/changes/apps-menu-personal-policy/specs/apps-menu-settings/spec.md#requirement-the-administrator-sets-a-personal-policy-per-personal-key-req-tqpp-001
	 * @spec openspec/specs/apps-menu-settings/spec.md#scenario-no-policy-leaves-everything-free
	 */
	public function testNoPolicyLeavesEverythingFree(): void {
		$settings = $this->settings();
		$this->assertSame(expected: array_fill_keys(AppMenuSettings::PERSONAL, 'free'), actual: $settings->policy()->all());
		$settings->saveDefaults(values: ['pinned' => ['mail']], known: self::KNOWN);
		$settings->saveOverrides(userId: 'anna', values: ['pinned' => ['deck']], known: self::KNOWN);
		$this->assertSame(expected: ['deck'], actual: $settings->effective(userId: 'anna')['pinned']);
		$this->assertArrayNotHasKey(key: AppMenuPolicy::KEY, array: $this->app);
	}//end testNoPolicyLeavesEverythingFree()

	/**
	 * Every key accepts free and fixed; only the three lists accept additive.
	 *
	 * @return array<string, array{0: string, 1: string, 2: bool}>
	 */
	public static function keyPolicies(): array {
		$cases = [];
		foreach (AppMenuSettings::PERSONAL as $key) {
			foreach (['free', 'fixed', 'additive'] as $policy) {
				$ok = $policy !== 'additive' || in_array($key, ['pinned', 'hidden', 'externalApps'], true) === true;
				$cases[$key . ' ' . $policy] = [$key, $policy, $ok];
			}
		}

		return $cases;
	}//end keyPolicies()

	/**
	 * Every key x policy is stored or refused naming `personalPolicy`, and a refusal stores nothing.
	 *
	 * @param string $key The personal key.
	 * @param string $policy The policy.
	 * @param bool $ok Whether it is allowed.
	 *
	 * @return void
	 *
	 * @spec openspec/changes/apps-menu-personal-policy/specs/apps-menu-settings/spec.md#requirement-the-administrator-sets-a-personal-policy-per-personal-key-req-tqpp-001
	 */
	#[DataProvider('keyPolicies')]
	public function testEveryKeyAndPolicy(string $key, string $policy, bool $ok): void {
		$settings = $this->settings();
		try {
			$settings->saveDefaults(values: ['columns' => 3, 'personalPolicy' => [$key => $policy]], known: self::KNOWN);
			$this->assertTrue(condition: $ok, message: 'accepted ' . $key . ' ' . $policy);
			$this->assertSame(expected: $policy, actual: $settings->policy()->policyOf(key: $key));
			$this->assertSame(expected: '3', actual: $this->app['menu.columns']);
		} catch (InvalidArgumentException $e) {
			$this->assertFalse(condition: $ok, message: 'refused ' . $key . ' ' . $policy);
			$this->assertSame(expected: 'personalPolicy', actual: $e->getMessage());
			$this->assertSame(expected: [], actual: $this->app);
		}
	}//end testEveryKeyAndPolicy()

	/**
	 * Scenario: an unknown key, a policy that is not one of three, or a value that is no map, is refused.
	 *
	 * @return void
	 *
	 * @spec openspec/changes/apps-menu-personal-policy/specs/apps-menu-settings/spec.md#requirement-the-administrator-sets-a-personal-policy-per-personal-key-req-tqpp-001
	 */
	public function testUnknownKeysAndValuesAreRefused(): void {
		foreach ([['columns' => 'fixed'], ['pinned' => 'locked'], ['pinned' => true], 'fixed', [0 => 'fixed']] as $value) {
			try {
				AppMenuPolicy::strict(value: $value);
				$this->fail(message: 'accepted ' . json_encode($value));
			} catch (InvalidArgumentException $e) {
				$this->assertSame(expected: 'personalPolicy', actual: $e->getMessage());
			}
		}

		$this->assertSame(expected: [], actual: AppMenuPolicy::strict(value: null));
		$this->assertSame(
			expected: ['hidden' => 'additive', 'pinned' => 'additive'],
			actual: AppMenuPolicy::strict(value: ['pinned' => 'additive', 'order' => 'free', 'hidden' => 'additive'])
		);
	}//end testUnknownKeysAndValuesAreRefused()

	/**
	 * A stored value that does not pass is read as free for the key it names; null and reset free everything.
	 *
	 * @return void
	 *
	 * @spec openspec/changes/apps-menu-personal-policy/specs/apps-menu-settings/spec.md#requirement-the-administrator-sets-a-personal-policy-per-personal-key-req-tqpp-001
	 */
	public function testAStoredValueThatDoesNotPassIsFree(): void {
		$this->app[AppMenuPolicy::KEY] = '{"pinned":"additive","order":"additive","columns":"fixed","hidden":"nope"}';
		$policy = (new AppMenuSettings(config: $this->config()))->policy();
		$this->assertSame(expected: ['pinned' => 'additive'], actual: $policy->stored());
		$this->assertSame(expected: 'free', actual: $policy->policyOf(key: 'order'));
		$this->app[AppMenuPolicy::KEY] = 'not json';
		$this->assertSame(expected: [], actual: $policy->stored());

		$settings = $this->settings();
		$settings->saveDefaults(values: ['personalPolicy' => ['order' => 'fixed']], known: self::KNOWN);
		$settings->saveDefaults(values: ['personalPolicy' => null], known: self::KNOWN);
		$this->assertArrayNotHasKey(key: AppMenuPolicy::KEY, array: $this->app);
		$settings->saveDefaults(values: ['personalPolicy' => ['order' => 'fixed']], known: self::KNOWN);
		$settings->resetDefaults();
		$this->assertArrayNotHasKey(key: AppMenuPolicy::KEY, array: $this->app);
	}//end testAStoredValueThatDoesNotPassIsFree()

	/**
	 * Scenario: a fixed order wins over the person's, and free again restores theirs.
	 *
	 * @return void
	 *
	 * @spec openspec/changes/apps-menu-personal-policy/specs/apps-menu-settings/spec.md#requirement-a-fixed-key-applies-the-administrators-value-to-everyone-req-tqpp-002
	 * @spec openspec/specs/apps-menu-settings/spec.md#scenario-a-fixed-order-wins-over-the-persons
	 */
	public function testAFixedOrderWinsAndFreeRestoresThePersons(): void {
		$settings = $this->settings();
		$settings->saveDefaults(values: ['order' => ['files', 'mail']], known: self::KNOWN);
		$settings->saveOverrides(userId: 'anna', values: ['order' => ['mail', 'files']], known: self::KNOWN);
		$settings->saveDefaults(values: ['personalPolicy' => ['order' => 'fixed']], known: self::KNOWN);
		$this->assertSame(expected: ['files', 'mail'], actual: $settings->effective(userId: 'anna')['order']);
		$this->assertSame(expected: '["mail","files"]', actual: $this->user['anna']['menu.order']);

		$settings->saveDefaults(values: ['personalPolicy' => ['order' => 'free']], known: self::KNOWN);
		$this->assertSame(expected: ['mail', 'files'], actual: $settings->effective(userId: 'anna')['order']);
	}//end testAFixedOrderWinsAndFreeRestoresThePersons()

	/**
	 * Every fixed key: the administrator's value applies, and a save naming it (a value or null) is refused.
	 *
	 * @return array<string, array{0: string, 1: mixed, 2: mixed}>
	 */
	public static function fixedKeys(): array {
		return [
			'order' => ['order', ['files', 'mail'], ['mail', 'files']],
			'pinned' => ['pinned', ['mail'], ['deck']],
			'hidden' => ['hidden', ['photos'], ['activity']],
			'showCreateButton' => ['showCreateButton', false, true],
			'showCreateRow' => ['showCreateRow', true, false],
			'showContactsMenu' => ['showContactsMenu', false, true],
		];
	}//end fixedKeys()

	/**
	 * A fixed key keeps the administrator's value and refuses a person's save.
	 *
	 * @param string $key The personal key.
	 * @param mixed $admin The administrator's value.
	 * @param mixed $own The person's value.
	 *
	 * @return void
	 *
	 * @spec openspec/changes/apps-menu-personal-policy/specs/apps-menu-settings/spec.md#requirement-a-fixed-key-applies-the-administrators-value-to-everyone-req-tqpp-002
	 */
	#[DataProvider('fixedKeys')]
	public function testAFixedKeyAppliesTheAdministratorsValue(string $key, mixed $admin, mixed $own): void {
		$settings = $this->settings();
		$settings->saveDefaults(values: [$key => $admin], known: self::KNOWN);
		$settings->saveOverrides(userId: 'anna', values: [$key => $own], known: self::KNOWN);
		$this->assertSame(expected: $own, actual: $settings->effective(userId: 'anna')[$key]);

		$settings->saveDefaults(values: ['personalPolicy' => [$key => 'fixed']], known: self::KNOWN);
		$this->assertSame(expected: $admin, actual: $settings->effective(userId: 'anna')[$key]);
		$stored = $this->user['anna'];
		foreach ([$own, null] as $value) {
			try {
				$settings->saveOverrides(userId: 'anna', values: [$key => $value], known: self::KNOWN);
				$this->fail(message: 'accepted ' . $key);
			} catch (InvalidArgumentException $e) {
				$this->assertSame(expected: $key, actual: $e->getMessage());
			}

			$this->assertSame(expected: $stored, actual: $this->user['anna']);
		}
	}//end testAFixedKeyAppliesTheAdministratorsValue()

	/**
	 * Fixed external apps list only the administrator's; free and additive add the person's after them.
	 *
	 * @return void
	 *
	 * @spec openspec/changes/apps-menu-personal-policy/specs/apps-menu-settings/spec.md#requirement-a-fixed-key-applies-the-administrators-value-to-everyone-req-tqpp-002
	 * @spec openspec/changes/apps-menu-personal-policy/specs/apps-menu-settings/spec.md#requirement-an-additive-list-keeps-the-administrators-entries-req-tqpp-003
	 */
	public function testExternalAppsUnderEachPolicy(): void {
		$settings = $this->settings();
		$settings->saveDefaults(values: ['externalApps' => [self::app(id: 'adm')]], known: self::KNOWN);
		$settings->saveOverrides(userId: 'anna', values: ['externalApps' => [self::app(id: 'own')]], known: self::KNOWN);
		$ids = static fn (array $apps): array => array_map(static fn (array $app): array => [$app['id'], $app['own']], $apps);
		$this->assertSame(expected: [['adm', false], ['own', true]], actual: $ids($settings->effective(userId: 'anna')['externalApps']));

		$settings->saveDefaults(values: ['personalPolicy' => ['externalApps' => 'additive']], known: self::KNOWN);
		$this->assertSame(expected: [['adm', false], ['own', true]], actual: $ids($settings->effective(userId: 'anna')['externalApps']));
		$settings->saveOverrides(userId: 'anna', values: ['externalApps' => [self::app(id: 'adm'), self::app(id: 'two')]], known: self::KNOWN);
		$this->assertSame(expected: [['adm', false], ['two', true]], actual: $ids($settings->effective(userId: 'anna')['externalApps']));

		$settings->saveDefaults(values: ['personalPolicy' => ['externalApps' => 'fixed']], known: self::KNOWN);
		$this->assertSame(expected: [['adm', false]], actual: $ids($settings->effective(userId: 'anna')['externalApps']));
	}//end testExternalAppsUnderEachPolicy()

	/**
	 * Scenario: the administrator's pins stay, the person's own follow, an empty own list is removed.
	 *
	 * @return void
	 *
	 * @spec openspec/changes/apps-menu-personal-policy/specs/apps-menu-settings/spec.md#requirement-an-additive-list-keeps-the-administrators-entries-req-tqpp-003
	 * @spec openspec/specs/apps-menu-settings/spec.md#scenario-the-administrators-pins-stay
	 */
	public function testTheAdministratorsPinsStay(): void {
		$settings = $this->settings();
		$settings->saveDefaults(values: ['pinned' => ['intranet', 'mail', 'calendar'], 'personalPolicy' => ['pinned' => 'additive']], known: self::KNOWN);
		$this->assertSame(expected: ['intranet', 'mail', 'calendar'], actual: $settings->effective(userId: 'anna')['pinned']);

		$stored = $settings->saveOverrides(userId: 'anna', values: ['pinned' => ['deck', 'mail']], known: self::KNOWN);
		$this->assertSame(expected: ['deck'], actual: $stored['pinned']);
		$this->assertSame(expected: '["deck"]', actual: $this->user['anna']['menu.pinned']);
		$this->assertSame(expected: ['intranet', 'mail', 'calendar', 'deck'], actual: $settings->effective(userId: 'anna')['pinned']);
		$this->assertSame(expected: ['intranet', 'mail', 'calendar'], actual: $settings->effective(userId: 'bob')['pinned']);

		$settings->saveOverrides(userId: 'anna', values: ['pinned' => ['mail']], known: self::KNOWN);
		$this->assertArrayNotHasKey(key: 'menu.pinned', array: $this->user['anna']);
		$this->assertSame(expected: ['intranet', 'mail', 'calendar'], actual: $settings->effective(userId: 'anna')['pinned']);
	}//end testTheAdministratorsPinsStay()

	/**
	 * Scenario: five pins in total, the administrator's first.
	 *
	 * @return void
	 *
	 * @spec openspec/changes/apps-menu-personal-policy/specs/apps-menu-settings/spec.md#requirement-an-additive-list-keeps-the-administrators-entries-req-tqpp-003
	 * @spec openspec/specs/apps-menu-settings/spec.md#scenario-five-pins-in-total
	 */
	public function testFivePinsInTotal(): void {
		$settings = $this->settings();
		$settings->saveDefaults(
			values: ['pinned' => ['intranet', 'mail', 'calendar', 'files'], 'personalPolicy' => ['pinned' => 'additive']],
			known: self::KNOWN
		);
		$stored = $settings->saveOverrides(userId: 'anna', values: ['pinned' => ['deck', 'talk']], known: self::KNOWN);
		$this->assertSame(expected: ['deck'], actual: $stored['pinned']);
		$this->assertSame(expected: ['intranet', 'mail', 'calendar', 'files', 'deck'], actual: $settings->effective(userId: 'anna')['pinned']);

		// Pins stored while the key was free are cut too.
		$this->user['anna']['menu.pinned'] = '["talk","deck","photos"]';
		$this->assertSame(expected: ['intranet', 'mail', 'calendar', 'files', 'talk'], actual: $settings->effective(userId: 'anna')['pinned']);
	}//end testFivePinsInTotal()

	/**
	 * Scenario: an app the administrator hid stays hidden.
	 *
	 * @return void
	 *
	 * @spec openspec/changes/apps-menu-personal-policy/specs/apps-menu-settings/spec.md#requirement-an-additive-list-keeps-the-administrators-entries-req-tqpp-003
	 * @spec openspec/specs/apps-menu-settings/spec.md#scenario-an-app-the-administrator-hid-stays-hidden
	 */
	public function testAnAppTheAdministratorHidStaysHidden(): void {
		$settings = $this->settings();
		$settings->saveDefaults(values: ['hidden' => ['photos'], 'personalPolicy' => ['hidden' => 'additive']], known: self::KNOWN);
		$settings->saveOverrides(userId: 'anna', values: ['hidden' => ['activity']], known: self::KNOWN);
		$this->assertSame(expected: ['photos', 'activity'], actual: $settings->effective(userId: 'anna')['hidden']);
		$settings->saveOverrides(userId: 'anna', values: ['hidden' => []], known: self::KNOWN);
		$this->assertSame(expected: ['photos'], actual: $settings->effective(userId: 'anna')['hidden']);
	}//end testAnAppTheAdministratorHidStaysHidden()

	/**
	 * The administrator's values of the personal keys, shipped where unset.
	 *
	 * @return void
	 *
	 * @spec openspec/changes/apps-menu-personal-policy/specs/apps-menu-settings/spec.md#requirement-menu-settings-show-what-a-person-may-not-change-req-tqpp-004
	 */
	public function testAdminValuesHoldThePersonalKeys(): void {
		$settings = $this->settings();
		$settings->saveDefaults(values: ['pinned' => ['mail'], 'columns' => 3], known: self::KNOWN);
		$values = AppMenuPolicy::adminValues(admin: array_merge(AppMenuSettings::DEFAULTS, $settings->defaults()));
		$this->assertSame(expected: AppMenuSettings::PERSONAL, actual: array_keys($values));
		$this->assertSame(expected: ['mail'], actual: $values['pinned']);
		$this->assertTrue(condition: $values['showCreateRow']);
	}//end testAdminValuesHoldThePersonalKeys()
}//end class
