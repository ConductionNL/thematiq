<?php

/**
 * Thematiq apps menu: what a person may change of each personal key, set by the administrator.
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
 * @spec openspec/changes/apps-menu-personal-policy/specs/apps-menu-settings/spec.md#requirement-the-administrator-sets-a-personal-policy-per-personal-key-req-tqpp-001
 */

declare(strict_types=1);

namespace OCA\Thematiq\Service;

use InvalidArgumentException;
use OCA\Thematiq\Kernel\Contracts\AppIdentity;
use OCP\IConfig;

/**
 * The personal policy: per personal key `free` (a person may change it, the default), `fixed`
 * (the administrator's value applies to everyone) or, for the three lists, `additive` (a person adds
 * their own entries, the administrator's stay). Kept in app value `menu.personalPolicy`, only the
 * keys that are not free.
 *
 * @spec openspec/changes/apps-menu-personal-policy/specs/apps-menu-settings/spec.md#requirement-the-administrator-sets-a-personal-policy-per-personal-key-req-tqpp-001
 */
final class AppMenuPolicy {

	/**
	 * The app config key.
	 *
	 * @var string
	 */
	public const KEY = 'menu.personalPolicy';

	/**
	 * The name of the policy in a save of the defaults, and in a refusal.
	 *
	 * @var string
	 */
	public const FIELD = 'personalPolicy';

	/**
	 * A person may change the key.
	 *
	 * @var string
	 */
	public const FREE = 'free';

	/**
	 * The administrator's value applies to everyone.
	 *
	 * @var string
	 */
	public const FIXED = 'fixed';

	/**
	 * A person adds their own entries; the administrator's stay.
	 *
	 * @var string
	 */
	public const ADDITIVE = 'additive';

	/**
	 * The keys that may be additive.
	 *
	 * @var array<int, string>
	 */
	public const LISTS = ['pinned', 'hidden', 'externalApps'];

	/**
	 * Constructor.
	 *
	 * @param IConfig $config Reads and writes the policy.
	 */
	public function __construct(
		private readonly IConfig $config,
	) {
	}//end __construct()

	/**
	 * The policy of every personal key, `free` where none is stored. A stored entry that does not
	 * pass is read as free.
	 *
	 * @return array<string, string> By personal key.
	 *
	 * @spec openspec/changes/apps-menu-personal-policy/specs/apps-menu-settings/spec.md#requirement-the-administrator-sets-a-personal-policy-per-personal-key-req-tqpp-001
	 */
	public function all(): array {
		$all = array_fill_keys(AppMenuSettings::PERSONAL, self::FREE);
		foreach ($this->stored() as $key => $policy) {
			$all[$key] = $policy;
		}

		return $all;
	}//end all()

	/**
	 * The policy of one personal key.
	 *
	 * @param string $key The personal key.
	 *
	 * @return string `free`, `fixed` or `additive`.
	 *
	 * @spec openspec/changes/apps-menu-personal-policy/specs/apps-menu-settings/spec.md#requirement-the-administrator-sets-a-personal-policy-per-personal-key-req-tqpp-001
	 */
	public function policyOf(string $key): string {
		return ($this->all()[$key] ?? self::FREE);
	}//end policyOf()

	/**
	 * The stored keys that are not free, each still passing its rule.
	 *
	 * @return array<string, string> By personal key.
	 *
	 * @spec openspec/changes/apps-menu-personal-policy/specs/apps-menu-settings/spec.md#requirement-the-administrator-sets-a-personal-policy-per-personal-key-req-tqpp-001
	 */
	public function stored(): array {
		$stored = json_decode((string)$this->config->getAppValue(AppIdentity::APP_ID, self::KEY, ''), true);
		if (is_array($stored) === false) {
			return [];
		}

		return self::permitted(stored: $stored);
	}//end stored()

	/**
	 * Of the stored entries, those still passing their rule that are not free.
	 *
	 * @param array<array-key, mixed> $stored The decoded stored policy.
	 *
	 * @return array<string, string> By personal key.
	 */
	private static function permitted(array $stored): array {
		$kept = [];
		foreach ($stored as $key => $policy) {
			if (is_string($key) === true && self::allows(key: $key, policy: $policy) === true && $policy !== self::FREE) {
				$kept[$key] = $policy;
			}
		}

		return $kept;
	}//end permitted()

	/**
	 * Store a policy as sent: null makes every key free again.
	 *
	 * @param mixed $value The policy as sent.
	 *
	 * @return array<string, string> The keys stored, the ones that are not free.
	 *
	 * @throws InvalidArgumentException Naming `personalPolicy` when a key or a policy is not allowed; nothing is stored then.
	 *
	 * @spec openspec/changes/apps-menu-personal-policy/specs/apps-menu-settings/spec.md#requirement-the-administrator-sets-a-personal-policy-per-personal-key-req-tqpp-001
	 */
	public function save(mixed $value): array {
		$clean = self::strict(value: $value);
		if ($clean === []) {
			$this->config->deleteAppValue(AppIdentity::APP_ID, self::KEY);
			return [];
		}

		$this->config->setAppValue(AppIdentity::APP_ID, self::KEY, (string)json_encode($clean));

		return $clean;
	}//end save()

	/**
	 * Make every key free again.
	 *
	 * @return void
	 *
	 * @spec openspec/changes/apps-menu-personal-policy/specs/apps-menu-settings/spec.md#requirement-the-administrator-sets-a-personal-policy-per-personal-key-req-tqpp-001
	 */
	public function reset(): void {
		$this->config->deleteAppValue(AppIdentity::APP_ID, self::KEY);
	}//end reset()

	/**
	 * Check a policy as sent: an unknown key, or a policy the key may not have, refuses it.
	 *
	 * @param mixed $value The policy as sent, or null.
	 *
	 * @return array<string, string> The keys that are not free.
	 *
	 * @throws InvalidArgumentException Naming `personalPolicy`.
	 *
	 * @spec openspec/changes/apps-menu-personal-policy/specs/apps-menu-settings/spec.md#requirement-the-administrator-sets-a-personal-policy-per-personal-key-req-tqpp-001
	 */
	public static function strict(mixed $value): array {
		if ($value === null) {
			return [];
		}

		if (is_array($value) === false) {
			throw new InvalidArgumentException(self::FIELD);
		}

		self::assertAllowed(entries: $value);
		$clean = array_diff($value, [self::FREE]);
		ksort($clean);

		return $clean;
	}//end strict()

	/**
	 * Refuse a policy that has a key that is not a personal key, or a policy the key does not allow.
	 *
	 * @param array<array-key, mixed> $entries The policy as sent, by personal key.
	 *
	 * @return void
	 *
	 * @throws InvalidArgumentException Naming `personalPolicy`.
	 */
	private static function assertAllowed(array $entries): void {
		foreach ($entries as $key => $policy) {
			if (is_string($key) === false || self::allows(key: $key, policy: $policy) === false) {
				throw new InvalidArgumentException(self::FIELD);
			}
		}
	}//end assertAllowed()

	/**
	 * The policies a personal key may have.
	 *
	 * @param string $key The key.
	 *
	 * @return array<int, string> None for a key that is not personal.
	 *
	 * @spec openspec/changes/apps-menu-personal-policy/specs/apps-menu-settings/spec.md#requirement-the-administrator-sets-a-personal-policy-per-personal-key-req-tqpp-001
	 */
	private static function choices(string $key): array {
		if (in_array($key, AppMenuSettings::PERSONAL, true) === false) {
			return [];
		}

		if (in_array($key, self::LISTS, true) === true) {
			return [self::FREE, self::ADDITIVE, self::FIXED];
		}

		return [self::FREE, self::FIXED];
	}//end choices()

	/**
	 * A person's keys as the policy lets them over the administrator's: a fixed key is dropped, an
	 * additive `pinned` or `hidden` is the administrator's entries with the person's added.
	 *
	 * @param array<string, mixed> $admin The administrator's settings, with the shipped values.
	 * @param array<string, mixed> $own The person's keys.
	 * @param array<string, string> $policy The policy, by personal key.
	 *
	 * @return array<string, mixed> The person's keys to lay over the administrator's.
	 *
	 * @spec openspec/changes/apps-menu-personal-policy/specs/apps-menu-settings/spec.md#requirement-an-additive-list-keeps-the-administrators-entries-req-tqpp-003
	 */
	public static function apply(array $admin, array $own, array $policy): array {
		foreach (array_keys($own) as $key) {
			$rule = ($policy[$key] ?? self::FREE);
			if ($rule === self::FIXED) {
				unset($own[$key]);
				continue;
			}

			if ($rule === self::ADDITIVE && in_array($key, ['pinned', 'hidden'], true) === true) {
				$own[$key] = self::cutPinned(list: array_values(array_unique(array_merge($admin[$key], $own[$key]))), key: $key);
			}
		}

		return $own;
	}//end apply()

	/**
	 * The pinned list cut to the most pins; any other list as it is.
	 *
	 * @param array<int, mixed> $list The merged list.
	 * @param string $key The personal key of the list.
	 *
	 * @return array<int, mixed> The list.
	 */
	private static function cutPinned(array $list, string $key): array {
		if ($key === 'pinned') {
			return array_slice($list, 0, AppMenuSettings::MAX_PINNED);
		}

		return $list;
	}//end cutPinned()

	/**
	 * Of each additive list in a save, the person's own entries only: the administrator's are
	 * dropped, and own pins are cut so the administrator's and the person's stay at most MAX_PINNED.
	 *
	 * @param array<string, mixed> $clean The checked values.
	 * @param array<string, mixed> $admin The administrator's settings, with the shipped values.
	 * @param array<string, string> $policy The policy, by personal key.
	 *
	 * @return array<string, mixed> The values to store; an additive list left empty is not stored.
	 *
	 * @spec openspec/changes/apps-menu-personal-policy/specs/apps-menu-settings/spec.md#requirement-an-additive-list-keeps-the-administrators-entries-req-tqpp-003
	 */
	public static function ownEntries(array $clean, array $admin, array $policy): array {
		foreach (self::additiveKeys(clean: $clean, policy: $policy) as $key) {
			$own = self::withoutAdmins(own: $clean[$key], admin: $admin[$key], key: $key);

			if ($key === 'pinned') {
				$own = array_slice($own, 0, max(0, AppMenuSettings::MAX_PINNED - count($admin['pinned'])));
			}

			unset($clean[$key]);
			if ($own !== []) {
				$clean[$key] = $own;
			}
		}

		return $clean;
	}//end ownEntries()

	/**
	 * The list keys that were sent and whose policy is additive.
	 *
	 * @param array<string, mixed> $clean The checked values.
	 * @param array<string, string> $policy The policy, by personal key.
	 *
	 * @return array<int, string> The keys.
	 */
	private static function additiveKeys(array $clean, array $policy): array {
		return array_filter(
			self::LISTS,
			static fn (string $key): bool => isset($clean[$key]) && ($policy[$key] ?? self::FREE) === self::ADDITIVE
		);
	}//end additiveKeys()

	/**
	 * The administrator's values of the personal keys.
	 *
	 * @param array<string, mixed> $admin The administrator's settings, with the shipped values.
	 *
	 * @return array<string, mixed> By personal key, in the order of AppMenuSettings::PERSONAL.
	 *
	 * @spec openspec/changes/apps-menu-personal-policy/specs/apps-menu-settings/spec.md#requirement-menu-settings-show-what-a-person-may-not-change-req-tqpp-004
	 */
	public static function adminValues(array $admin): array {
		$values = [];
		foreach (AppMenuSettings::PERSONAL as $key) {
			$values[$key] = ($admin[$key] ?? AppMenuSettings::DEFAULTS[$key]);
		}

		return $values;
	}//end adminValues()

	/**
	 * A list without the administrator's entries: external apps by id, the other lists by key.
	 *
	 * @param array<int, mixed> $own The list as sent.
	 * @param array<int, mixed> $admin The administrator's list.
	 * @param string $key The list.
	 *
	 * @return array<int, mixed> The person's own entries.
	 *
	 * @spec openspec/changes/apps-menu-personal-policy/specs/apps-menu-settings/spec.md#requirement-an-additive-list-keeps-the-administrators-entries-req-tqpp-003
	 */
	private static function withoutAdmins(array $own, array $admin, string $key): array {
		if ($key !== 'externalApps') {
			return array_values(array_diff($own, $admin));
		}

		$ids = array_column($admin, 'id');

		return array_values(array_filter($own, static fn (array $app): bool => in_array(($app['id'] ?? null), $ids, true) === false));
	}//end withoutAdmins()

	/**
	 * Whether a key may have a policy.
	 *
	 * @param string $key The key.
	 * @param mixed $policy The policy.
	 *
	 * @return bool
	 *
	 * @spec openspec/changes/apps-menu-personal-policy/specs/apps-menu-settings/spec.md#requirement-the-administrator-sets-a-personal-policy-per-personal-key-req-tqpp-001
	 */
	private static function allows(string $key, mixed $policy): bool {
		return is_string($policy) === true && in_array($policy, self::choices(key: $key), true) === true;
	}//end allows()
}//end class
