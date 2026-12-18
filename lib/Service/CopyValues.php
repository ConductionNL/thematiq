<?php

/**
 * Thematiq Copy Values.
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
 * The rules every piece of page copy a token set carries follows: the login
 * page's ({@see LoginCopyService}) and the not-found page's
 * ({@see NotFoundCopyService}).
 *
 * A value is one string, used in every language, or a map from a language
 * code to a string. A language the map does not name gets nothing, so the
 * page keeps Nextcloud's own words. A value longer than {@see self::MAX_LENGTH}
 * is dropped, not cut, and an address must be an http(s) address or a path on
 * this server.
 *
 * @spec openspec/specs/workplace-layout/spec.md
 */
class CopyValues {

	/**
	 * The longest value accepted; anything longer is dropped, not cut.
	 *
	 * @var int
	 */
	public const MAX_LENGTH = 300;

	/**
	 * The string a value stands for in a language: the value itself, or the
	 * map's entry for the language, else for its primary subtag (`nl` for
	 * `nl_NL`). Null when there is none, or when it is empty or too long.
	 *
	 * @param mixed $value A string or a map from language code to string.
	 * @param string $language The request's language code.
	 *
	 * @return string|null The trimmed string, or null.
	 *
	 * @spec openspec/specs/workplace-layout/spec.md#requirement-a-token-set-may-carry-the-login-copy
	 */
	public static function pick(mixed $value, string $language): string|null {
		$value = self::text(value: $value, language: $language);
		if ($value === null) {
			return null;
		}

		$value = trim($value);
		if ($value === '' || mb_strlen($value) > self::MAX_LENGTH) {
			return null;
		}

		return $value;
	}//end pick()

	/**
	 * The string a value stands for in a language, as written: the value itself, or
	 * the map's entry for the language, else for its primary subtag. Null when there is none.
	 *
	 * @param mixed $value A string or a map from language code to string.
	 * @param string $language The request's language code.
	 *
	 * @return string|null The string, or null.
	 *
	 * @spec openspec/specs/workplace-layout/spec.md#requirement-a-token-set-may-carry-the-login-copy
	 */
	public static function text(mixed $value, string $language): string|null {
		if (is_array($value) === true) {
			$primary = strtolower((string)preg_replace('/[-_].*$/', '', $language));
			$value = ($value[$language] ?? $value[$primary] ?? null);
		}

		if (is_string($value) === false) {
			return null;
		}

		return $value;
	}//end text()

	/**
	 * The picked values of an entry: each given key that has a value in the language.
	 *
	 * @param array<array-key, mixed> $values The entry.
	 * @param array{keys: list<string>, language: string} $spec The keys to pick and the request's language.
	 *
	 * @return array<string, string> The picked values.
	 *
	 * @spec openspec/specs/workplace-layout/spec.md#requirement-a-token-set-may-carry-the-login-copy
	 */
	public static function pickedKeys(array $values, array $spec): array {
		$picked = [];
		foreach ($spec['keys'] as $key) {
			$value = self::pick(value: ($values[$key] ?? null), language: $spec['language']);
			if ($value !== null) {
				$picked[$key] = $value;
			}
		}

		return $picked;
	}//end pickedKeys()

	/**
	 * One link in a language, or null when it has no label, no address or an address that is not allowed.
	 *
	 * @param array<mixed> $row The link as written.
	 * @param string $language The request's language code.
	 *
	 * @return array{label: string, url: string}|null The link.
	 *
	 * @spec openspec/specs/workplace-layout/spec.md#requirement-a-token-set-may-carry-the-not-found-copy
	 */
	public static function link(array $row, string $language): array|null {
		$label = self::pick(value: ($row['label'] ?? null), language: $language);
		$url = self::pick(value: ($row['url'] ?? null), language: $language);
		if ($label === null || $url === null || self::isAddress(value: $url) === false) {
			return null;
		}

		return ['label' => $label, 'url' => $url];
	}//end link()

	/**
	 * Whether an address may be linked: an absolute http(s) address, or a
	 * path on this server (not a protocol-relative one).
	 *
	 * @param string $value The trimmed address.
	 *
	 * @return bool True when it may be linked.
	 *
	 * @spec openspec/specs/workplace-layout/spec.md#requirement-a-token-set-may-carry-the-login-copy
	 */
	public static function isAddress(string $value): bool {
		return (preg_match('#^(https?:/{2}[^\s]+|/(?!/)[^\s]*)$#i', $value) === 1);
	}//end isAddress()

	/**
	 * The camel-case name a key goes by in an initial state: `sso_label` is `ssoLabel`.
	 *
	 * @param string $key The key, as written in token-sets.json.
	 *
	 * @return string The camel-case name.
	 *
	 * @spec openspec/specs/workplace-layout/spec.md#requirement-a-token-set-may-carry-the-not-found-copy
	 */
	public static function camel(string $key): string {
		return lcfirst(str_replace(' ', '', ucwords(str_replace('_', ' ', $key))));
	}//end camel()

	/**
	 * The values a source states for a page's copy keys, in the keys' order; null for a key it leaves out.
	 *
	 * @param array<mixed> $source A token set's or the administrator's copy block.
	 * @param array<int, string> $keys The copy keys, in snake case.
	 *
	 * @return array<string, mixed> Key => value as written.
	 *
	 * @spec openspec/specs/workplace-layout/spec.md#requirement-a-token-set-may-carry-the-not-found-copy
	 */
	public static function only(array $source, array $keys): array {
		$values = [];
		foreach ($keys as $key) {
			$values[$key] = ($source[$key] ?? null);
		}

		return $values;
	}//end only()

	/**
	 * Copy values picked in the request's language, by camel-case name, leaving out the ones with no usable text.
	 *
	 * @param array<string, mixed> $values Key => value as written, from {@see self::only()}.
	 * @param string $language The request's language code.
	 *
	 * @return array<string, string> Camel-case name => value.
	 *
	 * @spec openspec/specs/workplace-layout/spec.md#requirement-a-token-set-may-carry-the-not-found-copy
	 */
	public static function picked(array $values, string $language): array {
		$copy = [];
		foreach ($values as $key => $value) {
			$picked = self::pick(value: $value, language: $language);
			if ($picked !== null) {
				$copy[self::camel(key: $key)] = $picked;
			}
		}

		return $copy;
	}//end picked()
}//end class
