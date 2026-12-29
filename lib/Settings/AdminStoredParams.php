<?php

/**
 * NL Design Admin Settings stored values.
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V.
 *
 * @category  Settings
 * @package   OCA\Thematiq
 * @author    Conduction <info@conduction.nl>
 * @copyright 2026 Conduction B.V.
 * @license   EUPL-1.2 https://joinup.ec.europa.eu/collection/eupl/eupl-text-eupl-12
 * @link      https://github.com/ConductionNL/thematiq
 *
 * @spec openspec/specs/admin-settings/spec.md
 */

declare(strict_types=1);

namespace OCA\Thematiq\Settings;

use OCA\Thematiq\Kernel\Contracts\AppIdentity;
use OCA\Thematiq\Kernel\Contracts\EnvironmentConfig;
use OCP\IConfig;

/**
 * The values the admin form shows as they are stored: the layout choices, the
 * apps menu switches, Nextcloud's own theming values and the environment marker.
 * Split from Admin.
 *
 * @spec openspec/specs/admin-settings/spec.md
 */
final class AdminStoredParams {

	/**
	 * The template parameter of each layout choice, and the app value it reads.
	 *
	 * @var array<string, string>
	 */
	private const LAYOUT_KEYS = [
		'workplaceLayout' => 'workplace_layout',
		'brandStripe' => 'brand_stripe',
		'navigationWidth' => 'navigation_width',
		'navigationActiveStyle' => 'navigation_active_style',
		'brandStripePlacement' => 'brand_stripe_placement',
		'brandStripeEdge' => 'brand_stripe_edge',
		'workplaceBarLogo' => 'workplace_bar_logo',
		'loginWatermark' => 'login_watermark',
		'headerStyle' => 'header_style',
	];

	/**
	 * The theming app values the Name, colour and logo cards show.
	 *
	 * @var array<int, string>
	 */
	private const CORE_KEYS = [
		'name', 'url', 'slogan', 'imprintUrl', 'privacyUrl',
		'primary_color', 'background_color', 'logoMime', 'backgroundMime', 'faviconMime',
	];

	/**
	 * Constructor.
	 *
	 * @param IConfig $config The config service.
	 */
	public function __construct(
		private readonly IConfig $config,
	) {
	}//end __construct()

	/**
	 * The administrator's own layout choices, as stored. An empty value means
	 * the option follows the active token set.
	 *
	 * @return array<string, mixed> The template parameters.
	 *
	 * @spec openspec/specs/workplace-layout/spec.md#requirement-the-workplace-layout-is-an-admin-option
	 * @spec openspec/specs/apps-menu-settings/spec.md#requirement-the-administrator-sets-the-defaults-on-thematiqs-admin-page-req-tqqt-003
	 */
	public function layout(): array {
		$params = [];
		foreach (self::LAYOUT_KEYS as $name => $key) {
			$params[$name] = $this->config->getAppValue(AppIdentity::APP_ID, $key, '');
		}

		$params['menuStyle'] = $this->menuValue(key: 'style', fallback: 'workplace');
		$params['showCreateButton'] = $this->createSwitch(key: 'showCreateButton');
		$params['showCreateRow'] = $this->createSwitch(key: 'showCreateRow');
		$params['showContactsMenu'] = $this->menuSwitch(key: 'showContactsMenu');

		return $params;
	}//end layout()

	/**
	 * One of the administrator's apps menu values (app value `menu.<key>`, stored as JSON).
	 *
	 * @param string $key The menu key.
	 * @param string $fallback What an absent or unreadable value gives.
	 *
	 * @return string The value.
	 *
	 * @spec openspec/specs/apps-menu-settings/spec.md#requirement-the-administrator-sets-the-defaults-on-thematiqs-admin-page-req-tqqt-003
	 */
	private function menuValue(string $key, string $fallback): string {
		$value = json_decode($this->config->getAppValue(AppIdentity::APP_ID, 'menu.' . $key, ''), true);
		if (is_string($value) === true && $value !== '') {
			return $value;
		}

		return $fallback;
	}//end menuValue()

	/**
	 * The administrator's value of one create switch: its own app value, else the former single
	 * switch `menu.showCreateActions` while that is not moved yet, else on.
	 *
	 * @param string $key `showCreateButton` or `showCreateRow`.
	 *
	 * @return bool Whether the switch is on for everyone.
	 *
	 * @spec openspec/specs/apps-menu-settings/spec.md#requirement-the-administrator-sets-the-defaults-on-thematiqs-admin-page-req-tqqt-003
	 */
	private function createSwitch(string $key): bool {
		foreach (['menu.' . $key, 'menu.showCreateActions'] as $stored) {
			$value = json_decode($this->config->getAppValue(AppIdentity::APP_ID, $stored, ''), true);
			if (is_bool($value) === true) {
				return $value;
			}
		}

		return true;
	}//end createSwitch()

	/**
	 * The administrator's value of one apps menu switch (app value `menu.<key>`, JSON), on when
	 * absent or unreadable.
	 *
	 * @param string $key The switch, such as `showContactsMenu`.
	 *
	 * @return bool Whether the switch is on for everyone.
	 *
	 * @spec openspec/specs/apps-menu-settings/spec.md#requirement-the-administrator-sets-the-contacts-menu-default-on-thematiqs-admin-page-req-tqcm-002
	 */
	private function menuSwitch(string $key): bool {
		$value = json_decode($this->config->getAppValue(AppIdentity::APP_ID, 'menu.' . $key, ''), true);
		if (is_bool($value) === true) {
			return $value;
		}

		return true;
	}//end menuSwitch()

	/**
	 * Nextcloud's own theming values, raw as Nextcloud stores them. An empty value means Nextcloud's default.
	 *
	 * @return array<string, string> The values by key.
	 *
	 * @spec openspec/specs/admin-settings/spec.md#requirement-the-name-colour-and-logo-tab-is-drawn-as-tqadminnamecolourlogo-req-aset-107
	 */
	public function coreValues(): array {
		$values = [];
		foreach (self::CORE_KEYS as $key) {
			$values[$key] = $this->config->getAppValue('theming', $key, '');
		}

		return $values;
	}//end coreValues()

	/**
	 * The environment config.php declares, shown read-only, and the command
	 * that sets it.
	 *
	 * @return array{environment: string, environmentCommand: string} The template parameters.
	 *
	 * @spec openspec/specs/environment-marker/spec.md
	 */
	public function environment(): array {
		return [
			'environment' => strtolower(trim($this->config->getSystemValueString(EnvironmentConfig::CONFIG_KEY, ''))),
			'environmentCommand' => EnvironmentConfig::OCC_SET_COMMAND,
		];
	}//end environment()
}//end class
