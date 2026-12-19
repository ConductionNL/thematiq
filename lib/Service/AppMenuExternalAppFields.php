<?php

/**
 * Thematiq apps menu: the field checks of an external app.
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
 * @spec openspec/specs/apps-menu-settings/spec.md#requirement-external-apps-are-checked-on-the-server
 */

declare(strict_types=1);

namespace OCA\Thematiq\Service;

/**
 * The field checks of an external app of the menu: texts, translated texts and addresses.
 * Split from AppMenuExternalApp to keep each class small.
 *
 * @spec openspec/specs/apps-menu-settings/spec.md#requirement-external-apps-are-checked-on-the-server
 */
final class AppMenuExternalAppFields {

	/**
	 * A language code a title or payoff map is keyed by: `nl`, `en`, `en_GB`, `pt-BR`.
	 *
	 * @var string
	 */
	private const LANGUAGE = '/^[a-z]{2,3}([_-][A-Za-z]{2,4})?$/';

	/**
	 * A title or payoff: one line of text, or a map of language code to such a line
	 * (`{"nl": "archief van het ministerie", "en": "the ministry's archive"}`).
	 *
	 * @param mixed $value The text or the map.
	 * @param int $max The most characters per text.
	 *
	 * @return string|array<string, string>|null The text or the map, or null when it is not allowed.
	 *
	 * @spec openspec/specs/apps-menu-settings/spec.md#requirement-external-apps-are-checked-on-the-server
	 */
	public static function words(mixed $value, int $max): string|array|null {
		if (is_array($value) === false) {
			return self::text(value: $value, max: $max);
		}

		return self::wordsMap(value: $value, max: $max);
	}//end words()

	/**
	 * Check a map of texts per language and clean it.
	 *
	 * @param array<mixed> $value The map.
	 * @param int          $max   The most characters per text.
	 *
	 * @return string|array<string, string>|null The map, an empty text when all texts are empty, or null.
	 */
	private static function wordsMap(array $value, int $max): string|array|null {
		if ($value === [] || count($value) > 20) {
			return null;
		}

		$map = self::languageMap(value: $value, max: $max);
		if ($map === null) {
			return null;
		}

		if (implode('', $map) === '') {
			return '';
		}

		return $map;
	}//end wordsMap()

	/**
	 * Check every language key and text of a map.
	 *
	 * @param array<mixed> $value The map.
	 * @param int          $max   The most characters per text.
	 *
	 * @return array<string, string>|null The cleaned map, or null when one entry is not allowed.
	 *
	 * @spec openspec/specs/apps-menu-settings/spec.md#requirement-external-apps-are-checked-on-the-server
	 */
	private static function languageMap(array $value, int $max): ?array {
		$map = [];
		foreach ($value as $language => $text) {
			$clean = self::text(value: $text, max: $max);
			if ($clean === null || self::isLanguage(language: $language) === false) {
				return null;
			}

			$map[$language] = $clean;
		}

		return $map;
	}//end languageMap()

	/**
	 * Whether a map key is a language code.
	 *
	 * @param mixed $language The key.
	 *
	 * @return bool True for a well-formed language code.
	 *
	 * @spec openspec/specs/apps-menu-settings/spec.md#requirement-external-apps-are-checked-on-the-server
	 */
	private static function isLanguage(mixed $language): bool {
		return is_string($language) === true && preg_match(self::LANGUAGE, $language) === 1;
	}//end isLanguage()

	/**
	 * A single line of text without markup, trimmed, at most `max` characters.
	 *
	 * @param mixed $value The text.
	 * @param int $max The most characters.
	 *
	 * @return string|null The text, or null when it is not allowed.
	 *
	 * @spec openspec/specs/apps-menu-settings/spec.md#requirement-external-apps-are-checked-on-the-server
	 */
	public static function text(mixed $value, int $max): ?string {
		if (is_string($value) === false) {
			return null;
		}

		$value = trim($value);
		if (mb_strlen($value) > $max || preg_match('/[<>\x00-\x1F\x7F]/u', $value) === 1) {
			return null;
		}

		return $value;
	}//end text()

	/**
	 * An https address with a host, or null. Plain http is allowed only on this machine's loopback
	 * address (localhost, 127.x, ::1), where a development or demo service runs without TLS.
	 *
	 * @param mixed $value The address.
	 *
	 * @return string|null The address.
	 *
	 * @spec openspec/specs/apps-menu-settings/spec.md#requirement-external-apps-are-checked-on-the-server
	 */
	public static function address(mixed $value): ?string {
		if (is_string($value) === false || strlen($value) > 2000) {
			return null;
		}

		$value = trim($value);

		if (self::usableAddress(value: $value) === false) {
			return null;
		}

		return $value;
	}//end address()

	/**
	 * Whether a trimmed address parses, has a host, no credentials and an allowed scheme.
	 *
	 * @param string $value The address.
	 *
	 * @return bool True when the address is usable.
	 */
	private static function usableAddress(string $value): bool {
		$parts = parse_url($value);
		if (self::usableParts(parts: $parts, value: $value) === false) {
			return false;
		}

		return self::allowedScheme(scheme: ($parts['scheme'] ?? ''), host: $parts['host']);
	}//end usableAddress()

	/**
	 * Whether a parsed address has a host, no credentials and no whitespace.
	 *
	 * @param array<string, mixed>|false $parts The parse_url result.
	 * @param string                     $value The address as written.
	 *
	 * @return bool True when the address is usable.
	 *
	 * @spec openspec/specs/apps-menu-settings/spec.md#requirement-external-apps-are-checked-on-the-server
	 */
	private static function usableParts(array|false $parts, string $value): bool {
		if ($parts === false || ($parts['host'] ?? '') === '') {
			return false;
		}

		return isset($parts['user']) === false && preg_match('/\s/', $value) !== 1;
	}//end usableParts()

	/**
	 * Whether an address's scheme is allowed: https anywhere, plain http only on loopback.
	 *
	 * @param string $scheme The scheme as written.
	 * @param string $host   The host.
	 *
	 * @return bool True when the scheme may be used for this host.
	 *
	 * @spec openspec/specs/apps-menu-settings/spec.md#requirement-external-apps-are-checked-on-the-server
	 */
	private static function allowedScheme(string $scheme, string $host): bool {
		$scheme = strtolower($scheme);

		return $scheme === 'https' || ($scheme === 'http' && self::isLoopback(host: $host) === true);
	}//end allowedScheme()

	/**
	 * Whether a host is this machine's loopback address.
	 *
	 * @param string $host The host.
	 *
	 * @return bool True for localhost, 127.x and ::1.
	 *
	 * @spec openspec/specs/apps-menu-settings/spec.md#requirement-external-apps-are-checked-on-the-server
	 */
	public static function isLoopback(string $host): bool {
		$host = strtolower(trim($host, '[]'));

		return $host === 'localhost' || $host === '::1' || preg_match('/^127(\.\d{1,3}){3}$/', $host) === 1;
	}//end isLoopback()
}//end class
