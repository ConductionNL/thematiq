<?php

/**
 * Thematiq App Menu Sections.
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
 * @spec openspec/specs/workplace-layout/spec.md
 */

declare(strict_types=1);

namespace OCA\Thematiq\Service;

/**
 * Reads the `groups` list of an apps menu block into the sections the menu may show.
 *
 * A section needs a title and at least one valid app; an app needs a valid id.
 * Anything else in the list is dropped, never an error.
 *
 * @SuppressWarnings(PHPMD.StaticAccess) - CopyValues holds the pure value rules shared with the login and not-found copy.
 *
 * @spec openspec/specs/workplace-layout/spec.md#requirement-a-token-set-may-group-the-apps-menu
 */
class AppMenuSections {

	/**
	 * The most sections.
	 *
	 * @var int
	 */
	public const MAX_GROUPS = 4;

	/**
	 * The most apps in one section.
	 *
	 * @var int
	 */
	public const MAX_APPS = 24;

	/**
	 * The sections that may be shown: a title and at least one valid app.
	 *
	 * @param array<mixed> $rows The `groups` list as written.
	 * @param string $language The request's language code.
	 *
	 * @return array<int, array<string, mixed>> The sections.
	 *
	 * @spec openspec/specs/workplace-layout/spec.md#requirement-a-token-set-may-group-the-apps-menu
	 */
	public static function groups(array $rows, string $language): array {
		$groups = [];
		foreach ($rows as $row) {
			$group = self::group(row: $row, language: $language);
			if ($group !== null) {
				$groups[] = $group;
			}
		}

		return array_slice($groups, 0, self::MAX_GROUPS);
	}//end groups()

	/**
	 * One section: a title, at least one valid app and an optional link.
	 *
	 * @param mixed $row The section as written.
	 * @param string $language The request's language code.
	 *
	 * @return array<string, mixed>|null The section, or null when it may not be shown.
	 *
	 * @spec openspec/specs/workplace-layout/spec.md#requirement-a-token-set-may-group-the-apps-menu
	 */
	private static function group(mixed $row, string $language): array|null {
		if (self::hasApps(row: $row) === false) {
			return null;
		}

		$title = CopyValues::pick(value: ($row['title'] ?? null), language: $language);
		$apps = self::apps(rows: $row['apps'], language: $language);
		if ($title === null || $apps === []) {
			return null;
		}

		$group = ['title' => $title, 'apps' => $apps];
		$link = self::link(row: ($row['link'] ?? null), language: $language);

		if ($link === null) {
			return $group;
		}

		return ($group + ['link' => $link]);
	}//end group()

	/**
	 * Whether a section row has an `apps` list.
	 *
	 * @param mixed $row The section as written.
	 *
	 * @return bool True for an array with an `apps` array.
	 */
	private static function hasApps(mixed $row): bool {
		return is_array($row) === true && is_array($row['apps'] ?? null) === true;
	}//end hasApps()

	/**
	 * The apps of a section: an app id (lower case, digits, underscores), an
	 * optional title (the name the menu and the top bar show instead of the
	 * app's own), an optional description and an optional `href`: a path on
	 * this server the menu links a tile of its own to when Nextcloud draws no
	 * tile for the app (an app without a navigation entry).
	 *
	 * @param array<mixed> $rows The `apps` list as written.
	 * @param string $language The request's language code.
	 *
	 * @return array<int, array{id: string, title?: string, description?: string, href?: string}> The apps.
	 *
	 * @spec openspec/specs/workplace-layout/spec.md#requirement-a-token-set-may-group-the-apps-menu
	 */
	private static function apps(array $rows, string $language): array {
		$apps = [];
		foreach ($rows as $row) {
			$app = self::app(row: $row, language: $language);
			if ($app !== null) {
				$apps[] = $app;
			}
		}

		return array_slice($apps, 0, self::MAX_APPS);
	}//end apps()

	/**
	 * One app of a section, or null when its id is not a valid app id.
	 *
	 * @param mixed $row The app as written: a row, or a bare app id.
	 * @param string $language The request's language code.
	 *
	 * @return array{id: string, title?: string, description?: string, href?: string}|null The app.
	 *
	 * @spec openspec/specs/workplace-layout/spec.md#requirement-a-token-set-may-group-the-apps-menu
	 */
	private static function app(mixed $row, string $language): ?array {
		if (is_array($row) === false) {
			$row = ['id' => $row];
		}

		$id = ($row['id'] ?? null);
		if (is_string($id) === false || preg_match('/^[a-z0-9_]{1,64}$/', $id) !== 1) {
			return null;
		}

		return ['id' => $id] + self::appCopy(row: $row, language: $language);
	}//end app()

	/**
	 * The title and description of a section app, each in the request's language when
	 * written, and its href when that is a local path.
	 *
	 * @param array<mixed> $row The app as written.
	 * @param string $language The request's language code.
	 *
	 * @return array{title?: string, description?: string, href?: string} The fields.
	 */
	private static function appCopy(array $row, string $language): array {
		$copy = [];
		foreach (['title', 'description'] as $key) {
			$value = CopyValues::pick(value: ($row[$key] ?? null), language: $language);
			if ($value !== null) {
				$copy[$key] = $value;
			}
		}

		$href = ($row['href'] ?? null);
		if (self::isLocalPath(path: $href) === true) {
			$copy['href'] = $href;
		}

		return $copy;
	}//end appCopy()

	/**
	 * Whether a value is a path on this server: a leading slash, then letters,
	 * digits, `_`, `-`, `.` and `/`, no `//` and no `..`.
	 *
	 * @param mixed $path The value.
	 *
	 * @return bool True for a local path.
	 *
	 * @psalm-assert-if-true string $path
	 *
	 * @spec openspec/changes/app-menu-link-tiles/specs/workplace-layout/spec.md
	 */
	private static function isLocalPath(mixed $path): bool {
		return is_string($path) === true
			&& preg_match('#^/[A-Za-z0-9_./-]{0,200}$#', $path) === 1
			&& str_contains($path, '//') === false
			&& str_contains($path, '..') === false;
	}//end isLocalPath()

	/**
	 * The link beside a section's heading: a label and an http(s) address or
	 * a path on this server, else null.
	 *
	 * @param mixed $row The `link` as written.
	 * @param string $language The request's language code.
	 *
	 * @return array{label: string, url: string}|null The link.
	 *
	 * @spec openspec/specs/workplace-layout/spec.md#requirement-a-token-set-may-group-the-apps-menu
	 */
	private static function link(mixed $row, string $language): array|null {
		if (is_array($row) === false) {
			return null;
		}

		$label = CopyValues::pick(value: ($row['label'] ?? null), language: $language);
		$url = CopyValues::pick(value: ($row['url'] ?? null), language: $language);
		if ($label === null || $url === null || CopyValues::isAddress(value: $url) === false) {
			return null;
		}

		return ['label' => $label, 'url' => $url];
	}//end link()

}//end class
