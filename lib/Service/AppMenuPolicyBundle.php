<?php

/**
 * Thematiq apps menu: the personal policy in a configuration bundle.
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
 * @spec openspec/changes/apps-menu-personal-policy/specs/apps-menu-settings/spec.md#requirement-the-personal-policy-is-audited-and-can-be-seeded-req-tqpp-005
 */

declare(strict_types=1);

namespace OCA\Thematiq\Service;

use InvalidArgumentException;
use OCP\IConfig;

/**
 * The bundle section `appMenu`: `{personalPolicy: {<personal key>: <policy>}}`. A bundle without
 * the section leaves the policy as it is; a policy that does not pass is a bundle error.
 *
 * @SuppressWarnings(PHPMD.StaticAccess) - AppMenuPolicy::strict() holds the policy rule.
 *
 * @spec openspec/changes/apps-menu-personal-policy/specs/apps-menu-settings/spec.md#requirement-the-personal-policy-is-audited-and-can-be-seeded-req-tqpp-005
 */
final class AppMenuPolicyBundle {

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
	 * The section for an export: the keys that are not free, `{}` when every key is.
	 *
	 * @return array<string, object> The section.
	 *
	 * @spec openspec/changes/apps-menu-personal-policy/specs/apps-menu-settings/spec.md#requirement-the-personal-policy-is-audited-and-can-be-seeded-req-tqpp-005
	 */
	public function exportBundle(): array {
		return [AppMenuPolicy::FIELD => (object)(new AppMenuPolicy(config: $this->config))->stored()];
	}//end exportBundle()

	/**
	 * Check the section of an import.
	 *
	 * @param mixed $section The section, or null when the bundle has none.
	 *
	 * @return array{errors: array<int, string>, value: array<string, string>|null} The policy to store, or null to leave it.
	 *
	 * @spec openspec/changes/apps-menu-personal-policy/specs/apps-menu-settings/spec.md#requirement-the-personal-policy-is-audited-and-can-be-seeded-req-tqpp-005
	 */
	public function validateBundle(mixed $section): array {
		if ($section === null) {
			return ['errors' => [], 'value' => null];
		}

		if (is_array($section) === false || array_key_exists(AppMenuPolicy::FIELD, $section) === false) {
			return ['errors' => ['"appMenu" must be an object with personalPolicy.'], 'value' => null];
		}

		return self::strictPolicy(policy: $section[AppMenuPolicy::FIELD]);
	}//end validateBundle()

	/**
	 * The bundle's personal policy, checked; an export handed over without a JSON round trip carries it as an object.
	 *
	 * @param mixed $policy The policy as the bundle carries it.
	 *
	 * @return array{errors: array<int, string>, value: array<string, string>|null} The policy to store, or the error.
	 */
	private static function strictPolicy(mixed $policy): array {
		if (is_object($policy) === true) {
			$policy = get_object_vars($policy);
		}

		try {
			return ['errors' => [], 'value' => AppMenuPolicy::strict(value: $policy)];
		} catch (InvalidArgumentException) {
			return [
				'errors' => ['"appMenu.personalPolicy" names a key that is not personal or a policy it may not have.'],
				'value' => null,
			];
		}
	}//end strictPolicy()

	/**
	 * Store a checked policy.
	 *
	 * @param array<string, string> $value The keys that are not free.
	 *
	 * @return void
	 *
	 * @spec openspec/changes/apps-menu-personal-policy/specs/apps-menu-settings/spec.md#requirement-the-personal-policy-is-audited-and-can-be-seeded-req-tqpp-005
	 */
	public function applyBundle(array $value): void {
		(new AppMenuPolicy(config: $this->config))->save(value: $value);
	}//end applyBundle()
}//end class
