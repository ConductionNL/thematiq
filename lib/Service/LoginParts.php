<?php

/**
 * Thematiq Login Parts.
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
 * The parts of the workplace a login page lists under its card (the La
 * Frankendesk SignIn board): a short label and a 24 by 24 icon path each.
 *
 * A `login` block may carry `parts`, a list of `{label, icon}`. The label is
 * one string or a map from a language code to a string, as every other login
 * value; a part without a label in the page's language is left out. The icon
 * is the `d` of one SVG path in a 24 by 24 box (Material Design Icons draw
 * them so) and is accepted only when it holds path commands and numbers, so
 * nothing but a path can reach the page. js/login-copy.js draws the list.
 *
 * @spec openspec/specs/workplace-layout/spec.md#requirement-the-login-card-may-list-the-parts-of-the-workplace
 */
final class LoginParts {

	/**
	 * The most parts drawn; the board shows six.
	 *
	 * @var int
	 */
	public const MAX_PARTS = 8;

	/**
	 * The longest icon path accepted.
	 *
	 * @var int
	 */
	public const MAX_PATH_LENGTH = 2000;

	/**
	 * The parts of a source in a language, or null when the source names none.
	 *
	 * @param array<string, mixed> $source A `login` block or the administrator's override.
	 * @param string $language The page's language code.
	 *
	 * @return array<int, array{label: string, icon: string}>|null The parts, or null.
	 *
	 * @spec openspec/specs/workplace-layout/spec.md#requirement-the-login-card-may-list-the-parts-of-the-workplace
	 */
	public static function fromSource(array $source, string $language): array|null {
		$parts = ($source['parts'] ?? null);
		if (self::isList(parts: $parts) === false) {
			return null;
		}

		$picked = [];
		foreach ($parts as $part) {
			$one = self::part(part: $part, language: $language);
			if ($one !== null && count($picked) < self::MAX_PARTS) {
				$picked[] = $one;
			}
		}

		return $picked;
	}//end fromSource()

	/**
	 * Whether a value is a list.
	 *
	 * @param mixed $parts The value.
	 *
	 * @return bool True for a list.
	 *
	 * @psalm-assert-if-true array<int, mixed> $parts
	 */
	private static function isList(mixed $parts): bool {
		return is_array($parts) === true && array_is_list($parts) === true;
	}//end isList()

	/**
	 * One part in a language, or null when it has no label there or no valid icon.
	 *
	 * @param mixed $part The part as written.
	 * @param string $language The page's language code.
	 *
	 * @return array{label: string, icon: string}|null The part.
	 *
	 * @SuppressWarnings(PHPMD.StaticAccess) - CopyValues holds the pure value rules every login value follows.
	 */
	private static function part(mixed $part, string $language): ?array {
		if (is_array($part) === false) {
			return null;
		}

		$label = CopyValues::pick(value: ($part['label'] ?? null), language: $language);
		$icon = ($part['icon'] ?? null);
		if ($label === null || self::isPath(value: $icon) === false) {
			return null;
		}

		return ['label' => $label, 'icon' => trim((string)$icon)];
	}//end part()

	/**
	 * Whether a value is one SVG path: commands, numbers, commas and spaces only.
	 *
	 * @param mixed $value The value.
	 *
	 * @return bool Whether it is.
	 *
	 * @spec openspec/specs/workplace-layout/spec.md#requirement-the-login-card-may-list-the-parts-of-the-workplace
	 */
	public static function isPath(mixed $value): bool {
		if (is_string($value) === false || strlen($value) > self::MAX_PATH_LENGTH) {
			return false;
		}

		return preg_match('/^\s*[Mm][MmLlHhVvCcSsQqTtAaZz0-9.,\s+-]*$/', $value) === 1;
	}//end isPath()
}//end class
