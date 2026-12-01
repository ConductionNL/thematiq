<?php

/**
 * Thematiq Login Aside.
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
 * @spec openspec/changes/login-aside/specs/workplace-layout/spec.md
 */

declare(strict_types=1);

namespace OCA\Thematiq\Service;

/**
 * The panel beside the login form: a few figures and one feature block (the
 * KVK SignIn board draws two figures and a "Werkplek" block). With an aside
 * the light workplace draws the login page in two columns, the form on the
 * left and the aside on the right.
 *
 * A `login` block may carry `aside`: `{figures, feature}`. `figures` is a list
 * of `{label, value, caption}`, `feature` one `{eyebrow, title, text}`. Every
 * value is one string or a map from a language code to a string, as every
 * other login value. A figure needs a value; a feature needs a title. Text
 * only: js/login-copy.js writes every value as text.
 *
 * @spec openspec/changes/login-aside/specs/workplace-layout/spec.md
 */
final class LoginAside {

	/**
	 * The most figures drawn; the board shows two in a row of two.
	 *
	 * @var int
	 */
	public const MAX_FIGURES = 4;

	/**
	 * Read the aside of one source, in the page's language.
	 *
	 * @param array<array-key, mixed> $source   The set's `login` block or the administrator's override.
	 * @param string                  $language The request's language.
	 *
	 * @return array{figures: list<array<string, string>>, feature: array<string, string>|null}|null The aside, or null.
	 *
	 * @spec openspec/changes/login-aside/specs/workplace-layout/spec.md
	 */
	public static function fromSource(array $source, string $language): ?array {
		$aside = ($source['aside'] ?? null);
		if (is_array($aside) === false) {
			return null;
		}

		$figures = self::figures(listed: ($aside['figures'] ?? null), language: $language);
		$feature = self::feature(feature: ($aside['feature'] ?? null), language: $language);
		if ($figures === [] && $feature === null) {
			return null;
		}

		return ['figures' => $figures, 'feature' => $feature];
	}//end fromSource()

	/**
	 * The figures of a list that have a value in the page's language, at most {@see self::MAX_FIGURES}.
	 *
	 * @param mixed  $listed   The `figures` entry.
	 * @param string $language The request's language.
	 *
	 * @return list<array<string, string>> The figures.
	 *
	 * @spec openspec/changes/login-widget-grid/specs/login-widget-grid/spec.md
	 */
	public static function figures(mixed $listed, string $language): array {
		$figures = [];
		if (is_array($listed) === false || array_is_list($listed) === false) {
			return $figures;
		}

		foreach ($listed as $figure) {
			$one = self::figure(figure: $figure, language: $language);
			if ($one !== null && count($figures) < self::MAX_FIGURES) {
				$figures[] = $one;
			}
		}

		return $figures;
	}//end figures()

	/**
	 * One figure, or null when it has no value in the page's language.
	 *
	 * @param mixed  $figure   One entry of `figures`.
	 * @param string $language The request's language.
	 *
	 * @return array<string, string>|null The figure's value, and its label and caption when given.
	 */
	private static function figure(mixed $figure, string $language): ?array {
		if (is_array($figure) === false) {
			return null;
		}

		$picked = self::picked(values: $figure, keys: ['label', 'value', 'caption'], language: $language);
		if (isset($picked['value']) === false) {
			return null;
		}

		return $picked;
	}//end figure()

	/**
	 * The feature block, or null when it has no title in the page's language.
	 *
	 * @param mixed  $feature  The `feature` entry.
	 * @param string $language The request's language.
	 *
	 * @return array<string, string>|null The feature's title, and its eyebrow and text when given.
	 *
	 * @spec openspec/changes/login-widget-grid/specs/login-widget-grid/spec.md
	 */
	public static function feature(mixed $feature, string $language): ?array {
		if (is_array($feature) === false) {
			return null;
		}

		$picked = self::picked(values: $feature, keys: ['eyebrow', 'title', 'text'], language: $language);
		if (isset($picked['title']) === false) {
			return null;
		}

		return $picked;
	}//end feature()

	/**
	 * The given keys that have a value in the page's language.
	 *
	 * @param array<array-key, mixed> $values   The entry.
	 * @param list<string>            $keys     The keys to read, in order.
	 * @param string                  $language The request's language.
	 *
	 * @return array<string, string> The picked values.
	 *
	 * @SuppressWarnings(PHPMD.StaticAccess) - CopyValues holds the pure value rules shared by the login copy.
	 */
	private static function picked(array $values, array $keys, string $language): array {
		$picked = [];
		foreach ($keys as $key) {
			$value = CopyValues::pick(value: ($values[$key] ?? null), language: $language);
			if ($value !== null) {
				$picked[$key] = $value;
			}
		}

		return $picked;
	}//end picked()
}//end class
