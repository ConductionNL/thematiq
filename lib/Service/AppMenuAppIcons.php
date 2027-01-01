<?php

/**
 * Thematiq apps menu: the glyph a set gives an app.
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
 * @spec openspec/specs/workplace-layout/spec.md#requirement-a-token-set-may-give-an-app-its-own-icon-in-the-apps-menu
 */

declare(strict_types=1);

namespace OCA\Thematiq\Service;

/**
 * The `app_icons` of an `app_menu` block: per app id (or external app key,
 * `external-<id>`), a 24px SVG path and an
 * optional stroke width. With a stroke the path is drawn as an outline, without
 * one it is filled. js/app-menu.js draws it as the app's mask icon on its tile
 * and its pin, in place of the app's own icon. Only path data is kept: the
 * letters and numbers of SVG path syntax, nothing that could be markup.
 *
 * @spec openspec/specs/workplace-layout/spec.md#requirement-a-token-set-may-give-an-app-its-own-icon-in-the-apps-menu
 */
class AppMenuAppIcons {

	/**
	 * The block key.
	 *
	 * @var string
	 */
	public const KEY = 'app_icons';

	/**
	 * The most apps with an icon.
	 *
	 * @var int
	 */
	public const MAX = 64;

	/**
	 * The longest path.
	 *
	 * @var int
	 */
	public const MAX_PATH = 4000;

	/**
	 * The thinnest and the thickest stroke.
	 *
	 * @var array{0: float, 1: float}
	 */
	public const STROKE = [0.5, 4.0];

	/**
	 * The icons as written, cleaned: `{appId: {path, stroke?}}`.
	 *
	 * @param mixed $value The `app_icons` value as written.
	 *
	 * @return array<string, array{path: string, stroke?: float}> The kept icons.
	 *
	 * @spec openspec/specs/workplace-layout/spec.md#requirement-a-token-set-may-give-an-app-its-own-icon-in-the-apps-menu
	 */
	public static function clean(mixed $value): array {
		if (is_array($value) === false) {
			return [];
		}

		return self::keep(rows: $value);
	}//end clean()

	/**
	 * The valid icons of the written rows, up to the maximum.
	 *
	 * @param array<array-key, mixed> $rows The `app_icons` rows as written.
	 *
	 * @return array<string, array{path: string, stroke?: float}> The kept icons.
	 */
	private static function keep(array $rows): array {
		$icons = [];
		foreach ($rows as $id => $row) {
			if (count($icons) >= self::MAX) {
				break;
			}

			$icon = self::icon(id: $id, row: $row);
			if ($icon !== null) {
				$icons[(string)$id] = $icon;
			}
		}

		return $icons;
	}//end keep()

	/**
	 * One icon: an app id or external app key (lower case, digits, underscores,
	 * hyphens) and a valid path.
	 *
	 * @param mixed $id The app id as written.
	 * @param mixed $row The icon as written.
	 *
	 * @return array{path: string, stroke?: float}|null The icon, or null.
	 */
	private static function icon(mixed $id, mixed $row): array|null {
		if (is_array($row) === false) {
			return null;
		}

		$path = ($row['path'] ?? null);
		if (self::isAppId(id: $id) === false || self::isPath(path: $path) === false) {
			return null;
		}

		$icon = ['path' => $path];
		$stroke = self::stroke(value: ($row['stroke'] ?? null));
		if ($stroke !== null) {
			$icon['stroke'] = $stroke;
		}

		return $icon;
	}//end icon()

	/**
	 * Whether a value is an app id or an external app's key (`external-<id>`):
	 * lower case letters, digits, underscores and hyphens.
	 *
	 * @param mixed $id The value.
	 *
	 * @return bool True for an app id.
	 *
	 * @psalm-assert-if-true string $id
	 */
	private static function isAppId(mixed $id): bool {
		return is_string($id) === true && preg_match('/^[a-z0-9_-]{1,64}$/', $id) === 1;
	}//end isAppId()

	/**
	 * Whether a value is SVG path data of at most {@see self::MAX_PATH} characters.
	 *
	 * @param mixed $path The value.
	 *
	 * @return bool True for path data.
	 *
	 * @psalm-assert-if-true string $path
	 */
	private static function isPath(mixed $path): bool {
		return is_string($path) === true && $path !== '' && strlen($path) <= self::MAX_PATH
			&& preg_match('/^[MmLlHhVvCcSsQqTtAaZz0-9 .,-]+$/', $path) === 1;
	}//end isPath()

	/**
	 * A stroke width within {@see self::STROKE}, else null.
	 *
	 * @param mixed $value The stroke as written.
	 *
	 * @return float|null The width.
	 */
	private static function stroke(mixed $value): float|null {
		if ((is_int($value) === false && is_float($value) === false) || $value < self::STROKE[0] || $value > self::STROKE[1]) {
			return null;
		}

		return (float)$value;
	}//end stroke()
}//end class
