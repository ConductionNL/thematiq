<?php

/**
 * Thematiq Login Hex Wave.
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
 * @spec openspec/changes/login-hex-wave/specs/login-hex-wave/spec.md
 */

declare(strict_types=1);

namespace OCA\Thematiq\Service;

/**
 * The animated hex grid behind the login page (design-system board
 * conduction/SignInAnimated): a honeycomb over the whole page, with fronts of
 * light that beat out from one origin cell, which can hold the set's emblem.
 *
 * A `login` block may carry `hex_wave`: `{origin_x, origin_y, origin_x_narrow,
 * origin_y_narrow, cell, emblem, enabled}`. Origins are px (a number) or a
 * percentage (`"20%"`); the narrow pair applies under 720px wide; `cell` is
 * the circumradius in px; `emblem` is an SVG under this app's `img/`;
 * `enabled: false` switches it off (the administrator's override can do that
 * for a set that ships it). Colours, speed and rhythm are the set's
 * `--cn-hex-wave-*` tokens in its CSS, not values here.
 *
 * @spec openspec/changes/login-hex-wave/specs/login-hex-wave/spec.md#requirement-a-token-set-may-draw-the-hex-wave-behind-its-login-page
 */
final class LoginHexWave {
	/**
	 * The smallest and largest cell, in px.
	 *
	 * @var array{0: int, 1: int}
	 */
	public const CELL_RANGE = [8, 120];

	/**
	 * The block for the page, or null when the source has none or switches it off.
	 *
	 * @param array<array-key, mixed> $source The set's `login` block or the administrator's override.
	 *
	 * @return array<string, int|string>|null The block, camel case, only the valid values.
	 *
	 * @spec openspec/changes/login-hex-wave/specs/login-hex-wave/spec.md#requirement-a-token-set-may-draw-the-hex-wave-behind-its-login-page
	 */
	public static function fromSource(array $source): ?array {
		$wave = ($source['hex_wave'] ?? null);
		if (is_array($wave) === false || ($wave['enabled'] ?? true) === false) {
			return null;
		}

		return array_merge(
			self::originsOf(wave: $wave),
			self::cellOf(wave: $wave),
			self::emblemOf(wave: $wave)
		);
	}//end fromSource()

	/**
	 * The valid origin offsets of a wave block, keyed by their camelCase names.
	 *
	 * @param array<string, mixed> $wave The wave block of the source.
	 *
	 * @return array<string, mixed>
	 */
	private static function originsOf(array $wave): array {
		$origins = [
			'origin_x'        => 'originX',
			'origin_y'        => 'originY',
			'origin_x_narrow' => 'originXNarrow',
			'origin_y_narrow' => 'originYNarrow',
		];
		$block   = [];
		foreach ($origins as $key => $camel) {
			if (self::isOrigin(value: ($wave[$key] ?? null)) === true) {
				$block[$camel] = $wave[$key];
			}
		}

		return $block;
	}//end originsOf()

	/**
	 * The cell size of a wave block when it lies in the allowed range.
	 *
	 * @param array<string, mixed> $wave The wave block of the source.
	 *
	 * @return array<string, int>
	 */
	private static function cellOf(array $wave): array {
		$cell = ($wave['cell'] ?? null);
		if (is_int($cell) === true && $cell >= self::CELL_RANGE[0] && $cell <= self::CELL_RANGE[1]) {
			return ['cell' => $cell];
		}

		return [];
	}//end cellOf()

	/**
	 * The emblem path of a wave block when it is a bundled svg under img/.
	 *
	 * @param array<string, mixed> $wave The wave block of the source.
	 *
	 * @return array<string, string>
	 */
	private static function emblemOf(array $wave): array {
		$emblem = ($wave['emblem'] ?? null);
		if (is_string($emblem) === true && preg_match('#^img/[a-z0-9_-]+(/[a-z0-9_-]+)*\.svg$#', $emblem) === 1) {
			return ['emblem' => $emblem];
		}

		return [];
	}//end emblemOf()

	/**
	 * Whether a value is an origin: a number of px from 0 to 10000, or a percentage from 0 to 100.
	 *
	 * @param mixed $value The value.
	 *
	 * @return bool True when it is.
	 *
	 * @spec openspec/changes/login-hex-wave/specs/login-hex-wave/spec.md#requirement-a-token-set-may-draw-the-hex-wave-behind-its-login-page
	 */
	public static function isOrigin(mixed $value): bool {
		return (self::isPxOrigin(value: $value) === true || self::isPercentOrigin(value: $value) === true);
	}//end isOrigin()

	/**
	 * Whether a value is a number of px from 0 to 10000.
	 *
	 * @param mixed $value The value.
	 *
	 * @return bool True when it is.
	 */
	private static function isPxOrigin(mixed $value): bool {
		return ((is_int($value) === true || is_float($value) === true) && $value >= 0 && $value <= 10000);
	}//end isPxOrigin()

	/**
	 * Whether a value is a percentage from 0 to 100.
	 *
	 * @param mixed $value The value.
	 *
	 * @return bool True when it is.
	 */
	private static function isPercentOrigin(mixed $value): bool {
		return (is_string($value) === true && preg_match('/^(100|[0-9]{1,2})(\.[0-9]+)?%$/', $value) === 1 && (float) $value <= 100);
	}//end isPercentOrigin()
}//end class
