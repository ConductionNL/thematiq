<?php

/**
 * The keys of the entries a person may pin or hide in the apps menu.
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
 * @spec openspec/specs/apps-menu-pins/spec.md#requirement-pins-are-stored-for-the-person-on-the-server
 */

declare(strict_types=1);

namespace OCA\Thematiq\Service;

use OCP\INavigationManager;

/**
 * The entry keys js/app-menu.js uses, as the server knows them for the signed-in person: every app
 * in Nextcloud's navigation, by its id and by the app id in its address, and every external app of
 * the menu. A value a person sends is checked against this list before it is stored.
 *
 * @SuppressWarnings(PHPMD.StaticAccess) - AppMenuExternalApp::key() names an external app's entry.
 *
 * @spec openspec/specs/apps-menu-pins/spec.md#requirement-pins-are-stored-for-the-person-on-the-server
 */
class AppMenuKeys {

	/**
	 * The ids of the fleet apps OpenProject's app menu may list, when the person can open them here.
	 *
	 * @var array<int, string>
	 */
	public const FLEET = [
		'openregister',
		'opencatalogi',
		'dossiq',
		'pipelinq',
		'shillinq',
		'learniq',
		'portaliq',
		'decidiq',
		'buildiq',
		'keepiq',
		'hermiq',
		'humaniq',
		'versioniq',
		'planninq',
		'integriq',
		'filinq',
		'thematiq',
		'launchpad',
		'stackiq',
		'larpinq',
	];

	/**
	 * Constructor.
	 *
	 * @param INavigationManager $navigation The person's navigation entries.
	 * @param AppMenuSettings|null $settings The external apps an administrator or the person added.
	 */
	public function __construct(
		private readonly INavigationManager $navigation,
		private readonly ?AppMenuSettings $settings = null,
	) {
	}//end __construct()

	/**
	 * The keys of the entries the person can see in the apps menu.
	 *
	 * @param string|null $userId The person, for their own external apps.
	 *
	 * @return array<int, string> The keys.
	 *
	 * @spec openspec/specs/apps-menu-pins/spec.md#requirement-pins-are-stored-for-the-person-on-the-server
	 */
	public function known(?string $userId = null): array {
		$keys = [];
		foreach ($this->navigation->getAll(INavigationManager::TYPE_APPS) as $entry) {
			$keys[] = (string)($entry['id'] ?? '');
			if (preg_match('/\/apps\/([a-z0-9_]+)/', (string)($entry['href'] ?? ''), $match) === 1) {
				$keys[] = $match[1];
			}
		}

		foreach (($this->settings?->effective(userId: $userId)['externalApps'] ?? []) as $app) {
			$keys[] = AppMenuExternalApp::key(app: $app);
		}

		return array_values(array_unique(array_filter($keys, static fn (string $key): bool => $key !== '')));
	}//end known()

	/**
	 * The fleet apps the person can open, in the order of their apps menu, for OpenProject's app menu.
	 * Paths start at `/apps/<id>`, never hold a host, and an app the person cannot open is not listed.
	 *
	 * @return array<int, array{app: string, name: string, path: string}> The apps.
	 *
	 * @spec openspec/changes/app-menu-pins-shared-bar/design.md#6-the-fleet-apps-in-openprojects-app-menu
	 */
	public function offered(): array {
		$offered = [];
		foreach ($this->navigation->getAll(INavigationManager::TYPE_APPS) as $entry) {
			$app   = (string)($entry['id'] ?? '');
			$path  = $this->pathOf(href: (string)($entry['href'] ?? ''), app: $app);
			$name  = trim((string)($entry['name'] ?? ''));
			$known = in_array($app, self::FLEET, true) === true;
			if ($known === true && $path !== '' && $name !== '') {
				$offered[] = ['app' => $app, 'name' => $name, 'path' => $path];
			}
		}

		return $offered;
	}//end offered()

	/**
	 * An entry's address from `/apps/<id>` on, without the host, or an empty string for another address.
	 *
	 * @param string $href The entry's address.
	 * @param string $app The app id of the entry.
	 *
	 * @return string The path.
	 */
	private function pathOf(string $href, string $app): string {
		$path  = (string)parse_url($href, PHP_URL_PATH);
		$query = (string)parse_url($href, PHP_URL_QUERY);
		$start = strpos($path, '/apps/'.$app);
		if ($start === false) {
			return '';
		}

		if ($query === '') {
			return substr($path, $start);
		}

		return substr($path, $start).'?'.$query;
	}//end pathOf()
}//end class
