<?php

/**
 * Thematiq apps menu: the name a set gives an app.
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
 * @spec openspec/changes/menu-app-titles/specs/workplace-layout/spec.md#requirement-a-token-set-may-rename-an-app-without-grouping-the-menu
 */

declare(strict_types=1);

namespace OCA\Thematiq\Service;

/**
 * The `app_titles` of an `app_menu` block: per app id, the name its pin and tile
 * show, as text or as a map of language code to text. Unlike a section app's
 * `title` it does not need `groups`, so the grid keeps Nextcloud's own list.
 * js/app-menu.js uses it when no section names the app.
 *
 * @SuppressWarnings(PHPMD.StaticAccess) - CopyValues holds the pure value rules shared with the login and not-found copy.
 *
 * @spec openspec/changes/menu-app-titles/specs/workplace-layout/spec.md#requirement-a-token-set-may-rename-an-app-without-grouping-the-menu
 */
class AppMenuAppTitles {

	/**
	 * The block key.
	 *
	 * @var string
	 */
	public const KEY = 'app_titles';

	/**
	 * The most titles one block may give.
	 *
	 * @var int
	 */
	public const MAX = 64;

	/**
	 * The titles of a block in the request's language, by app id. An entry with an
	 * invalid id or no text in that language is left out.
	 *
	 * @param mixed  $value    The block's `app_titles` as written.
	 * @param string $language The request's language code.
	 *
	 * @return array<string, string> App id => title.
	 *
	 * @spec openspec/changes/menu-app-titles/specs/workplace-layout/spec.md#requirement-a-token-set-may-rename-an-app-without-grouping-the-menu
	 */
	public static function clean(mixed $value, string $language): array {
		if (is_array($value) === false) {
			return [];
		}

		$titles = [];
		foreach ($value as $id => $title) {
			$text = self::title(id: $id, title: $title, language: $language);
			if ($text !== null && count($titles) < self::MAX) {
				$titles[(string)$id] = $text;
			}
		}

		return $titles;
	}//end clean()

	/**
	 * One entry's title in the request's language, or null for an invalid id or no text.
	 *
	 * @param mixed  $id       The app id as written.
	 * @param mixed  $title    The title as written.
	 * @param string $language The request's language code.
	 *
	 * @return string|null The title, or null.
	 */
	private static function title(mixed $id, mixed $title, string $language): string|null {
		if (is_string($id) === false || preg_match('/^[a-z0-9_-]{1,64}$/', $id) !== 1) {
			return null;
		}

		return CopyValues::pick(value: $title, language: $language);
	}//end title()
}//end class
