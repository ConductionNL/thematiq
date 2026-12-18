<?php

/**
 * Thematiq apps menu: the menu settings, admin defaults with per-user overrides.
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V.
 *
 * @category  Service
 * @package   OCA\Thematiq
 * @author    Conduction <info@conduction.nl>
 * @copyright 2026 Conduction B.V.
 * @license   EUPL-1.2 https://joinup.ec.europa.eu/collection/eupl/eupl-text-eupl-12
 * @link      https://github.com/ConductionNL/thematiq
 *
 * @spec openspec/specs/apps-menu-settings/spec.md#requirement-menu-settings-are-admin-defaults-with-per-user-overrides
 */

declare(strict_types=1);

namespace OCA\Thematiq\Service;

use InvalidArgumentException;
use OCA\Thematiq\AppInfo\Application;
use OCP\IConfig;

/**
 * How the apps menu looks and what it holds. An administrator sets every key for everyone (app
 * values `menu.<key>`), the Theming keys `titles` and `topBarTitles` included. A person overrides
 * only the personal keys, `order`, `pinned`, `hidden`,
 * their own `externalApps`, the two create switches `showCreateButton` and `showCreateRow`
 * and the contacts menu switch `showContactsMenu`, in user values with the same names; the override wins, and a
 * person's external apps follow the administrator's. Every value is checked before it is stored:
 * one value that is not allowed refuses the whole save.
 *
 * @SuppressWarnings(PHPMD.StaticAccess) - AppMenuOrder::clean() and AppMenuExternalApp hold the shared value rules.
 * @SuppressWarnings(PHPMD.TooManyPublicMethods) - the menu settings' one entry point; policy() hands out the personal policy.
 * @SuppressWarnings(PHPMD.ExcessiveClassComplexity) - the read and write paths of every kind of key; the policy rules live in AppMenuPolicy.
 *
 * @spec openspec/specs/apps-menu-settings/spec.md#requirement-menu-settings-are-admin-defaults-with-per-user-overrides
 * @spec openspec/specs/apps-menu-settings/spec.md#requirement-the-contacts-menu-in-the-top-bar-switches-off-for-a-person-req-tqcm-001
 */
class AppMenuSettings {

	/**
	 * The prefix of every app and user config key.
	 *
	 * @var string
	 */
	public const PREFIX = 'menu.';

	/**
	 * The shipped values, used where nobody set one.
	 *
	 * @var array<string, mixed>
	 */
	public const DEFAULTS = [
		'style' => 'workplace',
		'columns' => 4,
		'rows' => 6,
		'rowsAboveFold' => 2,
		'showCreateButton' => true,
		'showCreateRow' => true,
		'showContactsMenu' => true,
		'showExternalApps' => true,
		'shape' => 'round',
		'tiles' => false,
		'titles' => true,
		'topBarTitles' => false,
		'payoff' => true,
		'iconSize' => 'large',
		'iconColour' => 'brand',
		'order' => [],
		'pinned' => [],
		'hidden' => [],
		'folded' => [],
		'externalApps' => [],
	];

	/**
	 * The keys a person may set for themselves. Every other key is an administrator's.
	 *
	 * @var array<int, string>
	 */
	public const PERSONAL = ['order', 'pinned', 'hidden', 'externalApps', 'showCreateButton', 'showCreateRow', 'showContactsMenu'];

	/**
	 * The former single switch of the Create button and the Create row, an administrator's key only.
	 * It moves once into both switches of CREATE_SWITCHES.
	 *
	 * @var string
	 */
	public const FORMER_CREATE_SWITCH = 'showCreateActions';

	/**
	 * The two switches of the quick actions: the Create button in the top bar and the Create row
	 * in the apps menu.
	 *
	 * @var array<int, string>
	 */
	public const CREATE_SWITCHES = ['showCreateButton', 'showCreateRow'];

	/**
	 * The allowed words of the choice settings.
	 *
	 * @var array<string, array<int, string>>
	 */
	public const CHOICES = [
		'style' => ['workplace', 'classic'],
		'shape' => ['round', 'square'],
		'iconSize' => ['small', 'large'],
		'iconColour' => ['brand', 'neutral'],
	];

	/**
	 * The allowed range of the number settings.
	 *
	 * @var array<string, array{0: int, 1: int}>
	 */
	public const RANGES = [
		'columns' => [2, 5],
		'rows' => [1, 12],
		'rowsAboveFold' => [1, 12],
	];

	/**
	 * The switches.
	 *
	 * @var array<int, string>
	 */
	public const SWITCHES = ['showCreateButton', 'showCreateRow', 'showContactsMenu', 'showExternalApps', 'tiles', 'titles', 'topBarTitles', 'payoff'];

	/**
	 * The most pinned apps.
	 *
	 * @var int
	 */
	public const MAX_PINNED = 5;

	/**
	 * Constructor.
	 *
	 * @param IConfig $config Reads and writes the values.
	 */
	public function __construct(
		private readonly IConfig $config,
	) {
	}//end __construct()

	/**
	 * The settings a person's menu uses: the shipped values, the administrator's, then the person's
	 * personal keys as the personal policy lets them: a fixed key keeps the administrator's value, an
	 * additive list adds the person's entries after the administrator's. `externalApps` holds the
	 * administrator's apps, then the person's own (none when fixed), each marked with `own`.
	 *
	 * @param string|null $userId The person, or null for the defaults alone.
	 *
	 * @return array<string, mixed> Every key of DEFAULTS.
	 *
	 * @spec openspec/specs/apps-menu-settings/spec.md#requirement-menu-settings-are-admin-defaults-with-per-user-overrides
	 * @spec openspec/changes/apps-menu-personal-policy/specs/apps-menu-settings/spec.md#requirement-a-fixed-key-applies-the-administrators-value-to-everyone-req-tqpp-002
	 * @spec openspec/changes/apps-menu-personal-policy/specs/apps-menu-settings/spec.md#requirement-an-additive-list-keeps-the-administrators-entries-req-tqpp-003
	 */
	public function effective(?string $userId): array {
		$admin = $this->defaults();
		$settings = array_merge(self::DEFAULTS, $admin);
		$external = array_map(static fn (array $app): array => $app + ['own' => false], ($admin['externalApps'] ?? []));
		if ($userId !== null) {
			$own = AppMenuPolicy::apply(admin: $settings, own: $this->overrides(userId: $userId), policy: $this->policy()->all());
			foreach ($own['externalApps'] ?? [] as $app) {
				$external[] = $app + ['own' => true];
			}

			unset($own['externalApps']);
			$settings = array_merge($settings, $own);
		}

		$settings['externalApps'] = $external;

		return $settings;
	}//end effective()

	/**
	 * The keys the administrator set, checked.
	 *
	 * @return array<string, mixed> The keys set.
	 *
	 * @spec openspec/specs/apps-menu-settings/spec.md#requirement-menu-settings-are-admin-defaults-with-per-user-overrides
	 * @spec openspec/specs/apps-menu-settings/spec.md#requirement-show-titles-in-the-top-bar-is-a-theming-choice-of-the-administrator-req-tqmt-005
	 */
	public function defaults(): array {
		$values = [];
		foreach (array_keys(self::DEFAULTS) as $key) {
			$stored = (string)$this->config->getAppValue(Application::APP_ID, self::PREFIX . $key, '');
			$this->keep(values: $values, key: $key, stored: $stored);
		}

		// Until the repair step moved it, the older menu labels option stands in.
		return $values + (new AppMenuTopBarTitles(config: $this->config))->legacyDefault();
	}//end defaults()

	/**
	 * The personal keys a person set, checked. Before `menu.order` existed the order was kept in
	 * `app_menu_order`; it is read when the new key is absent.
	 *
	 * @param string $userId The person.
	 *
	 * @return array<string, mixed> The keys set.
	 *
	 * @spec openspec/specs/apps-menu-settings/spec.md#requirement-menu-settings-are-admin-defaults-with-per-user-overrides
	 * @spec openspec/specs/apps-menu-settings/spec.md#requirement-the-create-button-and-the-create-row-switch-on-and-off-independently-req-tqqt-001
	 */
	public function overrides(string $userId): array {
		$values = [];
		foreach (self::PERSONAL as $key) {
			$stored = (string)$this->config->getUserValue($userId, Application::APP_ID, self::PREFIX . $key, '');
			if ($stored === '' && $key === 'order') {
				$stored = (string)$this->config->getUserValue($userId, Application::APP_ID, AppMenuOrder::LEGACY_KEY, '');
			}

			$this->keep(values: $values, key: $key, stored: $stored);
		}

		return $values;
	}//end overrides()

	/**
	 * Store a person's personal keys. A key that is not personal, or that the personal policy fixed,
	 * is refused; a key sent as null goes back to the administrator's value. Of an additive list only
	 * the person's own entries are stored: the administrator's are dropped, and own pins are cut so
	 * the administrator's and the person's stay at most MAX_PINNED.
	 *
	 * @param string $userId The person.
	 * @param array<mixed> $values The values as sent.
	 * @param array<int, string> $known The keys of the entries the person can see.
	 *
	 * @return array<string, mixed> The values stored.
	 *
	 * @throws InvalidArgumentException Naming the first key or value that is not allowed; nothing is stored then.
	 *
	 * @spec openspec/specs/apps-menu-settings/spec.md#requirement-menu-settings-are-checked-before-they-are-stored
	 * @spec openspec/changes/apps-menu-personal-policy/specs/apps-menu-settings/spec.md#requirement-a-fixed-key-applies-the-administrators-value-to-everyone-req-tqpp-002
	 * @spec openspec/changes/apps-menu-personal-policy/specs/apps-menu-settings/spec.md#requirement-an-additive-list-keeps-the-administrators-entries-req-tqpp-003
	 */
	public function saveOverrides(string $userId, array $values, array $known): array {
		$policy = $this->policy()->all();
		self::assertPersonal(values: $values, policy: $policy);
		$clean = self::strict(values: $values, known: $known);
		$clean = AppMenuPolicy::ownEntries(clean: $clean, admin: array_merge(self::DEFAULTS, $this->defaults()), policy: $policy);
		foreach (array_keys($values) as $key) {
			if (array_key_exists($key, $clean) === true) {
				$this->config->setUserValue($userId, Application::APP_ID, self::PREFIX . $key, (string)json_encode($clean[$key]));
				continue;
			}

			$this->config->deleteUserValue($userId, Application::APP_ID, self::PREFIX . $key);
		}

		return $clean;
	}//end saveOverrides()

	/**
	 * Refuse a key that is not personal or that the administrator fixed.
	 *
	 * @param array<mixed> $values The values as sent.
	 * @param array<array-key, mixed> $policy The personal policy per key.
	 *
	 * @return void
	 *
	 * @throws InvalidArgumentException Naming the first key that is not allowed.
	 */
	private static function assertPersonal(array $values, array $policy): void {
		foreach (array_keys($values) as $key) {
			if (in_array($key, self::PERSONAL, true) === false || $policy[$key] === AppMenuPolicy::FIXED) {
				throw new InvalidArgumentException((string)$key);
			}
		}
	}//end assertPersonal()

	/**
	 * Store the administrator's values for everyone. A key sent as null goes back to the shipped
	 * value. `personalPolicy` is checked with the rest and stored in `menu.personalPolicy`.
	 * The former `showCreateActions`, as an older setup wizard sends it, is read as both
	 * create switches and never stored.
	 *
	 * @param array<mixed> $values The values as sent.
	 * @param array<int, string> $known The keys of the entries the administrator can see.
	 *
	 * @return array<string, mixed> The values stored.
	 *
	 * @throws InvalidArgumentException Naming the first key or value that is not allowed; nothing is stored then.
	 *
	 * @spec openspec/specs/apps-menu-settings/spec.md#requirement-menu-settings-are-checked-before-they-are-stored
	 * @spec openspec/specs/apps-menu-settings/spec.md#requirement-the-former-create-switch-moves-into-the-two-new-switches-req-tqqt-002
	 * @spec openspec/changes/apps-menu-personal-policy/specs/apps-menu-settings/spec.md#requirement-the-administrator-sets-a-personal-policy-per-personal-key-req-tqpp-001
	 */
	public function saveDefaults(array $values, array $known): array {
		$values = self::withoutFormerCreateSwitch(values: $values);
		$policy = null;
		if (array_key_exists(AppMenuPolicy::FIELD, $values) === true) {
			$policy = AppMenuPolicy::strict(value: $values[AppMenuPolicy::FIELD]);
			unset($values[AppMenuPolicy::FIELD]);
		}

		$clean = self::strict(values: $values, known: $known);
		if ($policy !== null) {
			$clean[AppMenuPolicy::FIELD] = $this->policy()->save(value: $policy);
		}

		foreach (array_keys($values) as $key) {
			if (array_key_exists($key, $clean) === true) {
				$this->config->setAppValue(Application::APP_ID, self::PREFIX . $key, (string)json_encode($clean[$key]));
				continue;
			}

			$this->config->deleteAppValue(Application::APP_ID, self::PREFIX . $key);
		}

		// The administrator chose: the older menu labels option no longer stands in.
		(new AppMenuTopBarTitles(config: $this->config))->forgetLegacyOnceChosen(values: $values);

		return $clean;
	}//end saveDefaults()

	/**
	 * Move the administrator's former single create switch (app value `menu.showCreateActions`)
	 * into `menu.showCreateButton` and `menu.showCreateRow` once. Runs where the external apps
	 * move runs: on the first page that draws the menu and when Menu settings opens.
	 *
	 * @return bool Whether a stored value was moved.
	 *
	 * @spec openspec/specs/apps-menu-settings/spec.md#requirement-the-former-create-switch-moves-into-the-two-new-switches-req-tqqt-002
	 */
	public function moveFormerCreateSwitch(): bool {
		return (new AppMenuFormerCreateSwitch(config: $this->config))->move();
	}//end moveFormerCreateSwitch()

	/**
	 * Values as sent with the former `showCreateActions` read as both create switches.
	 *
	 * @param array<mixed> $values The values as sent.
	 *
	 * @return array<mixed> The values without the former key.
	 *
	 * @spec openspec/specs/apps-menu-settings/spec.md#requirement-the-former-create-switch-moves-into-the-two-new-switches-req-tqqt-002
	 */
	public static function withoutFormerCreateSwitch(array $values): array {
		return AppMenuFormerCreateSwitch::strip(values: $values);
	}//end withoutFormerCreateSwitch()

	/**
	 * Remove a person's personal keys, so the administrator's values apply again.
	 *
	 * @param string $userId The person.
	 *
	 * @return void
	 *
	 * @spec openspec/specs/apps-menu-settings/spec.md#requirement-reset-to-default
	 */
	public function resetOverrides(string $userId): void {
		foreach (self::PERSONAL as $key) {
			$this->config->deleteUserValue($userId, Application::APP_ID, self::PREFIX . $key);
		}

		$this->config->deleteUserValue($userId, Application::APP_ID, AppMenuOrder::LEGACY_KEY);
	}//end resetOverrides()

	/**
	 * Remove the administrator's values and the personal policy, so the shipped values apply again.
	 *
	 * @return void
	 *
	 * @spec openspec/specs/apps-menu-settings/spec.md#requirement-reset-to-default
	 */
	public function resetDefaults(): void {
		foreach (array_keys(self::DEFAULTS) as $key) {
			$this->config->deleteAppValue(Application::APP_ID, self::PREFIX . $key);
		}

		$this->config->deleteAppValue(Application::APP_ID, self::PREFIX . self::FORMER_CREATE_SWITCH);
		$this->config->deleteAppValue(Application::APP_ID, AppMenuTopBarTitles::LEGACY_KEY);
		$this->policy()->reset();
	}//end resetDefaults()

	/**
	 * Check values as sent: an unknown key, or a value outside its rule, refuses them all. Null
	 * leaves a key out.
	 *
	 * @param array<mixed> $values The values as sent.
	 * @param array<int, string>|null $known The entry keys `order`, `pinned` and `hidden` may name, or null for any well-formed key.
	 *
	 * @return array<string, mixed> The clean values.
	 *
	 * @throws InvalidArgumentException Naming the first key that is not allowed.
	 *
	 * @spec openspec/specs/apps-menu-settings/spec.md#requirement-menu-settings-are-checked-before-they-are-stored
	 */
	public static function strict(array $values, array|null $known): array {
		$clean = [];
		foreach ($values as $key => $value) {
			$key = self::settingKey(key: $key);
			if ($value === null) {
				continue;
			}

			$checked = self::check(key: $key, value: $value, known: $known);
			if ($checked === null) {
				throw new InvalidArgumentException($key);
			}

			$clean[$key] = $checked;
		}

		return $clean;
	}//end strict()

	/**
	 * A key of the values as sent, when it names a setting.
	 *
	 * @param int|string $key The key.
	 *
	 * @return string The key.
	 *
	 * @throws InvalidArgumentException When the key names no setting.
	 */
	private static function settingKey(int|string $key): string {
		if (is_string($key) === false || array_key_exists($key, self::DEFAULTS) === false) {
			throw new InvalidArgumentException((string)$key);
		}

		return $key;
	}//end settingKey()

	/**
	 * The personal policy the administrator set.
	 *
	 * @return AppMenuPolicy
	 *
	 * @spec openspec/changes/apps-menu-personal-policy/specs/apps-menu-settings/spec.md#requirement-the-administrator-sets-a-personal-policy-per-personal-key-req-tqpp-001
	 */
	public function policy(): AppMenuPolicy {
		return new AppMenuPolicy(config: $this->config);
	}//end policy()

	/**
	 * Add a stored JSON value to a list when it still passes its rule.
	 *
	 * @param array<string, mixed> $values The values so far.
	 * @param string $key The setting.
	 * @param string $stored The JSON, or empty.
	 *
	 * @return void
	 *
	 * @spec openspec/specs/apps-menu-settings/spec.md#requirement-menu-settings-are-admin-defaults-with-per-user-overrides
	 */
	private function keep(array &$values, string $key, string $stored): void {
		if ($stored === '') {
			return;
		}

		$checked = self::check(key: $key, value: json_decode($stored, true), known: null);
		if ($checked !== null) {
			$values[$key] = $checked;
		}
	}//end keep()

	/**
	 * One value checked against its key's rule.
	 *
	 * @param string $key The setting.
	 * @param mixed $value The value.
	 * @param array<int, string>|null $known The entry keys a list may name, or null for any well-formed key.
	 *
	 * @return mixed The clean value, or null when it is not allowed.
	 *
	 * @spec openspec/specs/apps-menu-settings/spec.md#requirement-menu-settings-are-checked-before-they-are-stored
	 */
	private static function check(string $key, mixed $value, array|null $known): mixed {
		if (self::isScalarKey(key: $key) === true) {
			return self::scalar(key: $key, value: $value);
		}

		if (is_array($value) === false) {
			return null;
		}

		if ($key === 'externalApps') {
			return AppMenuExternalApp::cleanList(apps: $value);
		}

		$keys = self::knownKeys(value: $value, known: $known);
		if ($key === 'pinned') {
			return array_slice($keys, 0, self::MAX_PINNED);
		}

		return $keys;
	}//end check()

	/**
	 * Whether a setting holds one choice, number or switch rather than a list.
	 *
	 * @param string $key The setting.
	 *
	 * @return bool True for a choice, number or switch.
	 *
	 * @spec openspec/specs/apps-menu-settings/spec.md#requirement-menu-settings-are-checked-before-they-are-stored
	 */
	private static function isScalarKey(string $key): bool {
		return isset(self::CHOICES[$key]) === true || isset(self::RANGES[$key]) === true
			|| in_array($key, self::SWITCHES, true) === true;
	}//end isScalarKey()

	/**
	 * One choice, number or switch checked against its key's rule.
	 *
	 * @param string $key The setting.
	 * @param mixed $value The value.
	 *
	 * @return mixed The clean value, or null when it is not allowed.
	 *
	 * @spec openspec/specs/apps-menu-settings/spec.md#requirement-menu-settings-are-checked-before-they-are-stored
	 */
	private static function scalar(string $key, mixed $value): mixed {
		if (isset(self::CHOICES[$key]) === true) {
			return self::choice(choices: self::CHOICES[$key], value: $value);
		}

		if (isset(self::RANGES[$key]) === true) {
			return self::number(value: $value, range: self::RANGES[$key]);
		}

		return self::toggle(value: $value);
	}//end scalar()

	/**
	 * A value that is one of the allowed choices, or null.
	 *
	 * @param array<int, string> $choices The allowed choices.
	 * @param mixed $value The value.
	 *
	 * @return string|null The choice, or null when it is not allowed.
	 *
	 * @spec openspec/specs/apps-menu-settings/spec.md#requirement-menu-settings-are-checked-before-they-are-stored
	 */
	private static function choice(array $choices, mixed $value): ?string {
		if (is_string($value) === true && in_array($value, $choices, true) === true) {
			return $value;
		}

		return null;
	}//end choice()

	/**
	 * A switch as true or false, or null when the value is not a switch value.
	 *
	 * @param mixed $value The value.
	 *
	 * @return bool|null The switch, or null when it is not allowed.
	 *
	 * @spec openspec/specs/apps-menu-settings/spec.md#requirement-menu-settings-are-checked-before-they-are-stored
	 */
	private static function toggle(mixed $value): ?bool {
		return match ($value) {
			true, 'true', '1', 1 => true,
			false, 'false', '0', 0 => false,
			default => null,
		};
	}//end toggle()

	/**
	 * The well-formed entry keys of a list that the list may name.
	 *
	 * @param array<mixed> $value The list as sent.
	 * @param array<int, string>|null $known The entry keys a list may name, or null for any well-formed key.
	 *
	 * @return array<int, string> The entry keys.
	 *
	 * @spec openspec/specs/apps-menu-settings/spec.md#requirement-menu-settings-are-checked-before-they-are-stored
	 */
	private static function knownKeys(array $value, ?array $known): array {
		return array_values(
			array_filter(
				AppMenuOrder::clean(keys: $value),
				static fn (string $entry): bool => $known === null || in_array($entry, $known, true) === true
			)
		);
	}//end knownKeys()

	/**
	 * A whole number inside a range, or null.
	 *
	 * @param mixed $value The value.
	 * @param array{0: int, 1: int} $range The lowest and highest allowed.
	 *
	 * @return int|null The number.
	 *
	 * @spec openspec/specs/apps-menu-settings/spec.md#requirement-menu-settings-are-checked-before-they-are-stored
	 */
	private static function number(mixed $value, array $range): ?int {
		$number = filter_var($value, FILTER_VALIDATE_INT);
		if (is_int($number) === true && $number >= $range[0] && $number <= $range[1]) {
			return $number;
		}

		return null;
	}//end number()
}//end class
