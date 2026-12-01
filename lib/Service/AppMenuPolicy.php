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
use OCA\Thematiq\AppInfo\Application;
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
	public function of(string $key): string {
		return ($this->all()[$key] ?? self::FREE);
	}//end of()

	/**
	 * The stored keys that are not free, each still passing its rule.
	 *
	 * @return array<string, string> By personal key.
	 *
	 * @spec openspec/changes/apps-menu-personal-policy/specs/apps-menu-settings/spec.md#requirement-the-administrator-sets-a-personal-policy-per-personal-key-req-tqpp-001
	 */
	public function stored(): array {
		$stored = json_decode((string)$this->config->getAppValue(Application::APP_ID, self::KEY, ''), true);
		if (is_array($stored) === false) {
			return [];
		}

		$kept = [];
		foreach ($stored as $key => $policy) {
			if (is_string($key) === true && self::allows(key: $key, policy: $policy) === true && $policy !== self::FREE) {
				$kept[$key] = $policy;
			}
		}

		return $kept;
	}//end stored()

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
			$this->config->deleteAppValue(Application::APP_ID, self::KEY);
			return [];
		}

		$this->config->setAppValue(Application::APP_ID, self::KEY, (string)json_encode($clean));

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
		$this->config->deleteAppValue(Application::APP_ID, self::KEY);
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

		$clean = [];
		foreach ($value as $key => $policy) {
			if (is_string($key) === false || self::allows(key: $key, policy: $policy) === false) {
				throw new InvalidArgumentException(self::FIELD);
			}

			if ($policy !== self::FREE) {
				$clean[$key] = $policy;
			}
		}

		ksort($clean);

		return $clean;
	}//end strict()

	/**
	 * The policies a personal key may have.
	 *
	 * @param string $key The key.
	 *
	 * @return array<int, string> None for a key that is not personal.
	 *
	 * @spec openspec/changes/apps-menu-personal-policy/specs/apps-menu-settings/spec.md#requirement-the-administrator-sets-a-personal-policy-per-personal-key-req-tqpp-001
	 */
	public static function choices(string $key): array {
		if (in_array($key, AppMenuSettings::PERSONAL, true) === false) {
			return [];
		}

		if (in_array($key, self::LISTS, true) === true) {
			return [self::FREE, self::ADDITIVE, self::FIXED];
		}

		return [self::FREE, self::FIXED];
	}//end choices()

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
