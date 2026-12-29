<?php

/**
 * Thematiq apps menu: move the admin page's external apps into the menu settings, once.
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
 * @spec openspec/specs/apps-menu-settings/spec.md#requirement-the-external-apps-of-the-admin-page-move-into-the-menu-settings
 */

declare(strict_types=1);

namespace OCA\Thematiq\Service;

use OCA\Thematiq\Kernel\Contracts\AppIdentity;
use OCP\IConfig;
use OCP\IL10N;

/**
 * Before the menu settings, an administrator gave the external apps an address each on the admin
 * page (app values `external_apps`, `openproject_url`, `openproject_modules`). Those apps become
 * entries of the administrator's `menu.externalApps` with their title, payoff, address and icon,
 * and keep their menu keys (`external-openproject-boards`, `external-wiki`), so a person's order,
 * pins and hidden apps still name them. The old values are removed, so the menu settings are the
 * only source. A marker makes it run once: a later reset of the defaults does not bring them back.
 * It runs on the first page that draws the menu and when Menu settings opens.
 *
 * @SuppressWarnings(PHPMD.StaticAccess) - AppMenuExternalApp holds the external app rule.
 *
 * @spec openspec/specs/apps-menu-settings/spec.md#requirement-the-external-apps-of-the-admin-page-move-into-the-menu-settings
 */
class AppMenuLegacyExternalApps {

	/**
	 * The app config key that records the move.
	 *
	 * @var string
	 */
	public const MARKER = 'menu.externalAppsMigrated';

	/**
	 * Constructor.
	 *
	 * @param IConfig $config Reads the old values and the marker.
	 * @param ExternalApps $externalApps Reads the admin page's apps.
	 * @param AppMenuSettings $settings Stores the moved apps.
	 */
	public function __construct(
		private readonly IConfig $config,
		private readonly ExternalApps $externalApps,
		private readonly AppMenuSettings $settings,
	) {
	}//end __construct()

	/**
	 * Move the apps when that has not happened yet.
	 *
	 * @param IL10N $l The language the moved titles are written in.
	 *
	 * @return int The number of apps moved; 0 when there was nothing to move or it ran before.
	 *
	 * @spec openspec/specs/apps-menu-settings/spec.md#requirement-the-external-apps-of-the-admin-page-move-into-the-menu-settings
	 */
	public function migrateOnce(IL10N $l): int {
		if ($this->config->getAppValue(AppIdentity::APP_ID, self::MARKER, '') === '1') {
			return 0;
		}

		$current = ($this->settings->defaults()['externalApps'] ?? []);
		$merged = $this->withMoved(current: $current, moved: $this->moved(l: $l));
		$added = (count($merged) - count($current));
		if ($added > 0) {
			$this->settings->saveDefaults(values: ['externalApps' => $merged], known: []);
		}

		$this->retireLegacyKeys();

		return $added;
	}//end migrateOnce()

	/**
	 * Delete the former external app keys and mark the move as done.
	 *
	 * @return void
	 */
	private function retireLegacyKeys(): void {
		foreach ([ExternalApps::CONFIG_KEY, OpenProjectModules::URL_KEY, OpenProjectModules::MODULES_KEY] as $key) {
			$this->config->deleteAppValue(AppIdentity::APP_ID, $key);
		}

		$this->config->setAppValue(AppIdentity::APP_ID, self::MARKER, '1');
	}//end retireLegacyKeys()

	/**
	 * The external apps with the moved ones added at the end; one whose id is already there is skipped.
	 *
	 * @param array<int, array<string, mixed>> $current The external apps the menu settings hold.
	 * @param array<int, array<string, mixed>> $moved The apps of the admin page, as external apps.
	 *
	 * @return array<int, array<string, mixed>> The external apps, the new ones last, each with its order.
	 */
	private function withMoved(array $current, array $moved): array {
		$taken = array_column($current, 'id');
		foreach ($moved as $app) {
			if (in_array($app['id'], $taken, true) === true) {
				continue;
			}

			$app['order'] = count($current);
			$current[] = $app;
		}

		return $current;
	}//end withMoved()

	/**
	 * The admin page's apps as external apps of the menu settings; one whose address the menu
	 * settings refuse is left out.
	 *
	 * @param IL10N $l The language of the titles.
	 *
	 * @return array<int, array<string, mixed>> The apps.
	 *
	 * @spec openspec/specs/apps-menu-settings/spec.md#requirement-the-external-apps-of-the-admin-page-move-into-the-menu-settings
	 */
	private function moved(IL10N $l): array {
		$apps = [];
		$icons = AppMenuExternalApp::icons();
		foreach (($this->externalApps->section(l: $l)['apps'] ?? []) as $index => $old) {
			$app = AppMenuExternalApp::clean(app: $this->movedApp(old: $old, icons: $icons) + ['order' => $index], index: $index);
			if ($app !== null) {
				$apps[] = $app;
			}
		}

		return $apps;
	}//end moved()

	/**
	 * One admin-page app in the shape of a menu-settings external app, without its order.
	 *
	 * @param array<string, mixed> $old The admin page's app (key, label, line, url).
	 * @param array<string, mixed> $icons The library icons, keyed by name.
	 *
	 * @return array<string, mixed> The app.
	 */
	private function movedApp(array $old, array $icons): array {
		$id = substr((string)$old['key'], strlen('external-'));

		return [
			'id' => $id,
			'title' => (string)$old['label'],
			'payoff' => (string)$old['line'],
			'url' => (string)$old['url'],
			'icon' => ['library' => $this->iconName(id: $id, icons: $icons)],
			'visible' => true,
		];
	}//end movedApp()

	/**
	 * The library icon of a moved app: its own app icon, the OpenProject module icon, or the link icon.
	 *
	 * @param string $id The app id.
	 * @param array<string, mixed> $icons The library icons, keyed by name.
	 *
	 * @return string The icon name.
	 */
	private function iconName(string $id, array $icons): string {
		$name = 'app-' . $id;
		if (str_starts_with($id, 'openproject-') === true) {
			$name = str_replace('_', '-', $id);
		}

		if (isset($icons[$name]) === false) {
			return 'link';
		}

		return $name;
	}//end iconName()
}//end class
