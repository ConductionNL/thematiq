<?php

/**
 * Thematiq apps menu: the menu values the active token set carries.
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
 * @spec openspec/changes/token-set-menu-defaults/specs/apps-menu-settings/spec.md#requirement-a-token-set-may-carry-apps-menu-defaults-req-tqsm-001
 */

declare(strict_types=1);

namespace OCA\Thematiq\Service;

use OCA\Thematiq\AppInfo\Application;
use OCP\IConfig;

/**
 * Reads the `menu` block of the active token set's entry in token-sets.json. Each value passes the
 * same rule as an administrator's value; an unknown key or a value outside its rule is left out,
 * so a wrong entry falls back to the shipped value instead of breaking the menu.
 *
 * @spec openspec/changes/token-set-menu-defaults/specs/apps-menu-settings/spec.md#requirement-a-token-set-may-carry-apps-menu-defaults-req-tqsm-001
 */
final class AppMenuSetDefaults {

	/**
	 * Constructor.
	 *
	 * @param IConfig             $config       Reads the active token set.
	 * @param DesignSystemService $designSystem Reads the set's manifest entry.
	 */
	public function __construct(
		private readonly IConfig $config,
		private readonly DesignSystemService $designSystem,
	) {
	}//end __construct()

	/**
	 * The menu values the active set declares, checked.
	 *
	 * @return array<string, mixed> Setting key => value, only keys of AppMenuSettings::DEFAULTS.
	 *
	 * @spec openspec/changes/token-set-menu-defaults/specs/apps-menu-settings/spec.md#requirement-a-token-set-may-carry-apps-menu-defaults-req-tqsm-001
	 */
	public function values(): array {
		$tokenSet = (string)$this->config->getAppValue(Application::APP_ID, 'token_set', 'nextcloud');
		$menu = ($this->designSystem->getTokenSetMeta(tokenSetId: $tokenSet)['menu'] ?? null);
		if (is_array($menu) === false) {
			return [];
		}

		return self::checked(menu: $menu);
	}//end values()

	/**
	 * The entries of a `menu` block that name a setting and pass its rule.
	 *
	 * @param array<mixed> $menu The block as declared.
	 *
	 * @return array<string, mixed> Setting key => checked value.
	 */
	private static function checked(array $menu): array {
		$rules = new AppMenuValueRules(known: null);
		$values = [];
		foreach ($menu as $key => $value) {
			$checked = null;
			if (is_string($key) === true && array_key_exists($key, AppMenuSettings::DEFAULTS) === true) {
				$checked = $rules->check(key: $key, value: $value);
			}

			if ($checked !== null) {
				$values[$key] = $checked;
			}
		}

		return $values;
	}//end checked()
}//end class
