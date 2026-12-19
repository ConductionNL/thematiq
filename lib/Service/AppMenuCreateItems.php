<?php

/**
 * Thematiq apps menu: what the top bar's create menu offers.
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
 * @spec openspec/changes/header-create-items/specs/workplace-quick-add/spec.md
 */

declare(strict_types=1);

namespace OCA\Thematiq\Service;

/**
 * The `create_items` of an `app_menu` block: the entries of the top bar's
 * create menu (js/header-create.js), in the order written. Without it the
 * menu keeps listing the Files creators and Nextcloud's actions.
 *
 * An entry is one of three kinds:
 *
 * - `{"own": true}`: the open app's own create action. It clicks the app's own
 *   create button and reads its text unless a `label` is given; left out on a
 *   page of an app without one.
 * - `{"kind": "document"}` (or `spreadsheet`, `presentation`, `whiteboard`):
 *   the Files creator of that kind, which makes the file and opens it; left
 *   out when no installed app offers it.
 * - `{"href": "/apps/mail/"}`: a page on this server; with `app`, left out
 *   when that app is not in the person's navigation.
 *
 * Each may carry a `label` (a string or a `{language: text}` map), a 24px SVG
 * `path` and a `stroke` width (an outline instead of a filled glyph). Only
 * path data and local paths are kept, nothing that could be markup.
 *
 * @SuppressWarnings(PHPMD.StaticAccess) - CopyValues and AppMenuAppIcons hold the pure value rules shared with the menu.
 *
 * @spec openspec/changes/header-create-items/specs/workplace-quick-add/spec.md
 */
class AppMenuCreateItems {

	/**
	 * The block key.
	 *
	 * @var string
	 */
	public const KEY = 'create_items';

	/**
	 * The most entries.
	 *
	 * @var int
	 */
	public const MAX = 12;

	/**
	 * The Files creator kinds an entry may name.
	 *
	 * @var array<int, string>
	 */
	public const KINDS = ['document', 'spreadsheet', 'presentation', 'whiteboard'];

	/**
	 * The entries as written, cleaned.
	 *
	 * @param mixed $value The `create_items` value as written.
	 * @param string $language The request's language code.
	 *
	 * @return array<int, array<string, mixed>> The kept entries:
	 *                                          `{own?: true, kind?, href?, app?, label?, path?, stroke?}`.
	 *
	 * @spec openspec/changes/header-create-items/specs/workplace-quick-add/spec.md
	 */
	public static function clean(mixed $value, string $language): array {
		if (is_array($value) === false || array_is_list($value) === false) {
			return [];
		}

		$items = [];
		foreach ($value as $row) {
			$item = self::item(row: $row, language: $language);
			if ($item !== null) {
				$items[] = $item;
			}
		}

		return array_slice($items, 0, self::MAX);
	}//end clean()

	/**
	 * One entry: its target (own, kind or href) and its optional looks.
	 *
	 * @param mixed $row The entry as written.
	 * @param string $language The request's language code.
	 *
	 * @return array<string, mixed>|null The entry, or null when it names no valid target.
	 */
	private static function item(mixed $row, string $language): ?array {
		if (is_array($row) === false) {
			return null;
		}

		$item = self::target(row: $row);
		if ($item === null) {
			return null;
		}

		$item = self::labelled(item: $item, label: CopyValues::pick(value: ($row['label'] ?? null), language: $language));
		if ($item === null) {
			return null;
		}

		return self::withIcon(item: $item, row: $row);
	}//end item()

	/**
	 * An entry with its label; without one only the app's own action stays, since it can name itself.
	 *
	 * @param array<string, mixed> $item The entry's target.
	 * @param string|null $label The label in the request's language, or null.
	 *
	 * @return array<string, mixed>|null The entry, or null when it needs a label and has none.
	 */
	private static function labelled(array $item, ?string $label): ?array {
		if ($label !== null) {
			return $item + ['label' => $label];
		}

		if (isset($item['own']) === true) {
			return $item;
		}

		return null;
	}//end labelled()

	/**
	 * An entry with its optional icon looks.
	 *
	 * @param array<string, mixed> $item The entry.
	 * @param array<mixed> $row The entry as written.
	 *
	 * @return array<string, mixed> The entry.
	 */
	private static function withIcon(array $item, array $row): array {
		$icon = AppMenuAppIcons::clean(value: ['item' => ($row + ['path' => null])]);
		if (isset($icon['item']) === true) {
			$item += $icon['item'];
		}

		return $item;
	}//end withIcon()

	/**
	 * What an entry does: the app's own action, a Files kind, or a local page.
	 *
	 * @param array<mixed> $row The entry as written.
	 *
	 * @return array<string, mixed>|null The target, or null.
	 */
	private static function target(array $row): ?array {
		if (($row['own'] ?? null) === true) {
			return ['own' => true];
		}

		$kind = ($row['kind'] ?? null);
		if (is_string($kind) === true && in_array($kind, self::KINDS, true) === true) {
			return ['kind' => $kind];
		}

		return self::localPage(row: $row);
	}//end target()

	/**
	 * A local page target, with the app it belongs to when the entry names a valid one.
	 *
	 * @param array<mixed> $row The entry as written.
	 *
	 * @return array{href: string, app?: string}|null The target, or null when the href is not a local path.
	 */
	private static function localPage(array $row): ?array {
		$href = ($row['href'] ?? null);
		if (self::isLocalPath(path: $href) === false) {
			return null;
		}

		$item = ['href' => $href];

		$app = ($row['app'] ?? null);
		if (is_string($app) === true && preg_match('/^[a-z0-9_]{1,64}$/', $app) === 1) {
			$item['app'] = $app;
		}

		return $item;
	}//end localPage()

	/**
	 * Whether a value is a path on this server: a leading slash, then letters,
	 * digits, `_`, `-`, `.` and `/`, no `//` and no `..`.
	 *
	 * @param mixed $path The value.
	 *
	 * @return bool True for a local path.
	 *
	 * @psalm-assert-if-true string $path
	 */
	private static function isLocalPath(mixed $path): bool {
		return is_string($path) === true
			&& preg_match('#^/[A-Za-z0-9_./-]{0,200}$#', $path) === 1
			&& str_contains($path, '//') === false
			&& str_contains($path, '..') === false;
	}//end isLocalPath()
}//end class
