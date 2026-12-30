<?php

/**
 * Thematiq external apps in the apps menu.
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
 * @spec openspec/specs/external-apps-in-the-app-menu/spec.md#requirement-the-apps-menu-lists-the-external-apps-from-menu-settings
 */

declare(strict_types=1);

namespace OCA\Thematiq\Service;

use OCA\Thematiq\Kernel\Contracts\AppIdentity;
use OCP\IConfig;
use OCP\IL10N;

/**
 * The "External apps" section of the workplace apps menu: the apps an administrator gave an
 * address, each a link that opens in a new tab. OpenProject keeps its own keys and is listed as
 * its modules ({@see OpenProjectModules}); the others are one entry each, their addresses in the
 * app config key `external_apps` as `{key: address}`. An app without an address is left out, so
 * the menu never shows a dead link. Nothing here contacts those addresses.
 *
 * @spec openspec/specs/external-apps-in-the-app-menu/spec.md#requirement-the-apps-menu-lists-the-external-apps-from-menu-settings
 */
class ExternalApps {

	/**
	 * The app config key of the addresses.
	 *
	 * @var string
	 */
	public const CONFIG_KEY = 'external_apps';

	/**
	 * OpenProject's key in the admin form.
	 *
	 * @var string
	 */
	public const OPENPROJECT = 'openproject';

	/**
	 * The apps besides OpenProject, in the order of the menu, by what they do: the product name
	 * and the path data of an outline icon on a 24 px grid.
	 *
	 * @var array<string, array{name: string, icon: string}>
	 */
	public const APPS = [
		'mail' => ['name' => 'Open-Xchange', 'icon' => 'M3 5h18v14H3zM3 6l9 7 9-7'],
		'chat' => ['name' => 'Element', 'icon' => 'M4 4h16v12H8l-4 4z'],
		'wiki' => ['name' => 'XWiki', 'icon' => 'M5 3h10l4 4v14H5zM15 3v4h4M8 12h8M8 16h6'],
		'code' => ['name' => 'Forgejo', 'icon' => 'M8 7l-5 5 5 5M16 7l5 5-5 5M14 4l-4 16'],
		'video' => ['name' => 'BigBlueButton', 'icon' => 'M3 6h13v12H3zM16 10l5-3v10l-5-3'],
	];

	/**
	 * Constructor.
	 *
	 * @param IConfig $config Reads and saves the addresses.
	 * @param OpenProjectModules $openProject OpenProject's address and modules.
	 */
	public function __construct(
		private readonly IConfig $config,
		private readonly OpenProjectModules $openProject,
	) {
	}//end __construct()

	/**
	 * OpenProject's address and modules, which keep their own keys.
	 *
	 * @return OpenProjectModules The OpenProject half.
	 *
	 * @spec openspec/specs/external-apps-in-the-app-menu/spec.md#requirement-the-apps-menu-lists-the-external-apps-from-menu-settings
	 */
	public function openProject(): OpenProjectModules {
		return $this->openProject;
	}//end openProject()

	/**
	 * The section for the menu, or null when no app has an address.
	 *
	 * @param IL10N $l The language of this request.
	 *
	 * @return array{title: string, note: string, apps: array<int, array{key: string, label: string, line: string, url: string, icon: string}>}|null
	 *
	 * @spec openspec/specs/external-apps-in-the-app-menu/spec.md#requirement-the-apps-menu-lists-the-external-apps-from-menu-settings
	 */
	public function section(IL10N $l): ?array {
		$apps = array_merge($this->openProjectApps(l: $l), $this->addressedApps(l: $l));
		if ($apps === []) {
			return null;
		}

		return ['title' => $l->t('External apps'), 'note' => $l->t('opens in a new tab'), 'apps' => $apps];
	}//end section()

	/**
	 * The enabled OpenProject modules as external apps.
	 *
	 * @param IL10N $l The language of the labels.
	 *
	 * @return array<int, array<string, mixed>> The apps.
	 */
	private function openProjectApps(IL10N $l): array {
		$apps = [];
		foreach (($this->openProject->section(l: $l)['modules'] ?? []) as $module) {
			$apps[] = [
				'key' => 'external-openproject-' . $module['key'],
				'label' => $module['label'],
				'line' => 'OpenProject',
				'url' => $module['url'],
				'icon' => $module['icon'],
			];
		}

		return $apps;
	}//end openProjectApps()

	/**
	 * The external apps that have an address configured.
	 *
	 * @param IL10N $l The language of the lines.
	 *
	 * @return array<int, array<string, mixed>> The apps.
	 */
	private function addressedApps(IL10N $l): array {
		$apps = [];
		$lines = $this->lines(l: $l);
		foreach ($this->addresses() as $key => $url) {
			$apps[] = [
				'key' => 'external-' . $key,
				'label' => self::APPS[$key]['name'],
				'line' => $lines[$key],
				'url' => $url,
				'icon' => self::APPS[$key]['icon'],
			];
		}

		return $apps;
	}//end addressedApps()

	/**
	 * Every app with its stored address, as the admin page shows them.
	 *
	 * @param IL10N $l The language of this request.
	 *
	 * @return array<int, array{key: string, name: string, line: string, url: string}>
	 *
	 * @spec openspec/specs/external-apps-in-the-app-menu/spec.md#requirement-the-apps-menu-lists-the-external-apps-from-menu-settings
	 */
	public function stored(IL10N $l): array {
		$openProject = $this->openProject->stored()['url'];
		$rows = [['key' => self::OPENPROJECT, 'name' => 'OpenProject', 'line' => $l->t('Projects and work packages'), 'url' => $openProject]];
		$addresses = $this->addresses();
		$lines = $this->lines(l: $l);
		foreach (self::APPS as $key => $app) {
			$rows[] = ['key' => $key, 'name' => $app['name'], 'line' => $lines[$key], 'url' => ($addresses[$key] ?? '')];
		}

		return $rows;
	}//end stored()

	/**
	 * Save the addresses given, by key. An empty address removes that app. One address that is not
	 * http or https refuses the whole save.
	 *
	 * @param array<mixed> $urls The addresses by key; keys left out stay as they are.
	 *
	 * @return array<int, string> The keys refused; empty when everything was saved.
	 *
	 * @spec openspec/specs/external-apps-in-the-app-menu/spec.md#requirement-the-apps-menu-lists-the-external-apps-from-menu-settings
	 */
	public function save(array $urls): array {
		[$clean, $refused] = $this->normalizeAll(urls: $urls);
		if ($refused !== []) {
			return $refused;
		}

		if (array_key_exists(self::OPENPROJECT, $clean) === true) {
			$this->openProject->save(url: $clean[self::OPENPROJECT], modules: null);
			unset($clean[self::OPENPROJECT]);
		}

		$this->storeAddresses(clean: $clean);

		return [];
	}//end save()

	/**
	 * Store the addresses with the saved ones merged in; an emptied address is dropped, and no address drops the key.
	 *
	 * @param array<string, string> $clean The normalized addresses to save, OpenProject left out.
	 *
	 * @return void
	 */
	private function storeAddresses(array $clean): void {
		$addresses = array_filter(array_merge($this->addresses(), $clean), static fn (string $url): bool => $url !== '');
		if ($addresses === []) {
			$this->config->deleteAppValue(AppIdentity::APP_ID, self::CONFIG_KEY);
			return;
		}

		$this->config->setAppValue(AppIdentity::APP_ID, self::CONFIG_KEY, (string)json_encode($addresses));
	}//end storeAddresses()

	/**
	 * Normalize every address of a save, by key, and collect the keys that were refused.
	 *
	 * @param array<mixed> $urls The addresses by key.
	 *
	 * @return array{0: array<string, string>, 1: array<int, string>} The clean addresses and the refused keys.
	 */
	private function normalizeAll(array $urls): array {
		$refused = [];
		$clean   = [];
		foreach ($this->knownAddresses(urls: $urls) as $key => $url) {
			$normalized = $this->openProject->normalize(value: $url);
			if ($url !== '' && $normalized === null) {
				$refused[] = $key;
				continue;
			}

			$clean[$key] = ($normalized ?? '');
		}

		return [$clean, $refused];
	}//end normalizeAll()

	/**
	 * The trimmed string addresses of the known apps; other keys are left out, other values read as empty.
	 *
	 * @param array<mixed> $urls The addresses by key.
	 *
	 * @return array<string, string>
	 */
	private function knownAddresses(array $urls): array {
		$known = [];
		foreach ($urls as $key => $url) {
			$key = (string)$key;
			if ($key === self::OPENPROJECT || isset(self::APPS[$key]) === true) {
				$known[$key] = '';
				if (is_string($url) === true) {
					$known[$key] = trim($url);
				}
			}
		}

		return $known;
	}//end knownAddresses()

	/**
	 * The stored addresses of the known apps that are http or https, in the order of APPS.
	 *
	 * @return array<string, string> The addresses by key.
	 *
	 * @spec openspec/specs/external-apps-in-the-app-menu/spec.md#requirement-the-apps-menu-lists-the-external-apps-from-menu-settings
	 */
	private function addresses(): array {
		$stored = json_decode($this->config->getAppValue(AppIdentity::APP_ID, self::CONFIG_KEY, ''), true);
		$addresses = [];
		if (is_array($stored) === false) {
			return $addresses;
		}

		foreach (array_keys(self::APPS) as $key) {
			$url = $this->storedUrl(value: ($stored[$key] ?? null));
			if ($url !== null) {
				$addresses[$key] = $url;
			}
		}

		return $addresses;
	}//end addresses()

	/**
	 * A stored address, normalized; null when it is not a string or not a valid address.
	 *
	 * @param mixed $value The stored value.
	 *
	 * @return string|null The address.
	 */
	private function storedUrl(mixed $value): ?string {
		if (is_string($value) === false) {
			return null;
		}

		return $this->openProject->normalize(value: $value);
	}//end storedUrl()

	/**
	 * The second line of each app: what it is for.
	 *
	 * @param IL10N $l The language of this request.
	 *
	 * @return array<string, string> The lines by key.
	 *
	 * @spec openspec/specs/external-apps-in-the-app-menu/spec.md#requirement-the-apps-menu-lists-the-external-apps-from-menu-settings
	 */
	private function lines(IL10N $l): array {
		return [
			'mail' => $l->t('Mail'),
			'chat' => $l->t('Chat'),
			'wiki' => $l->t('Knowledge base'),
			'code' => $l->t('Code'),
			'video' => $l->t('Video meetings'),
		];
	}//end lines()
}//end class
