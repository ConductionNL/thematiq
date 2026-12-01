<?php

/**
 * Thematiq Login Widget Props.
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
 * @spec openspec/changes/login-widget-grid/specs/login-widget-grid/spec.md
 */

declare(strict_types=1);

namespace OCA\Thematiq\Service;

use DateTimeImmutable;
use Exception;

/**
 * The props of the public login widgets, read from configuration in the
 * page's language. Every value comes out as plain text; an address comes out
 * only when it may be linked; a widget with nothing to show, an expired text
 * and a notice outside its window come out as null and are not drawn.
 *
 * Types: `login-text` (`title`, `markdown`, `expires`), `login-notice`
 * (`level`, `title`, `text`, `from`, `until`), `login-links` (`title`,
 * `links`: `{label, url}`), `login-image` (`src`, `alt`, `link`) and
 * `login-contact` (`title`, `hours`: `{days, time}`, `phone`, `email`,
 * `address`). Every text is one string or a language map.
 *
 * @spec openspec/changes/login-widget-grid/specs/login-widget-grid/spec.md
 */
final class LoginWidgetProps {

	/**
	 * The longest markdown a text widget holds.
	 *
	 * @var int
	 */
	public const MAX_MARKDOWN = 4000;

	/**
	 * The most entries a list (links, opening hours) holds.
	 *
	 * @var int
	 */
	public const MAX_ITEMS = 12;

	/**
	 * The notice levels.
	 *
	 * @var list<string>
	 */
	public const LEVELS = ['info', 'warning', 'error'];

	/**
	 * The widget types this class reads.
	 *
	 * @var list<string>
	 */
	public const TYPES = ['login-text', 'login-notice', 'login-links', 'login-image', 'login-contact'];

	/**
	 * A widget's props, or null for another type or nothing to show.
	 *
	 * @param string                  $key      The widget type.
	 * @param array<array-key, mixed> $props    The configured props.
	 * @param string                  $language The request's language.
	 * @param DateTimeImmutable       $now      The moment the page is drawn.
	 *
	 * @return array<string, mixed>|null The props.
	 *
	 * @spec openspec/changes/login-widget-grid/specs/login-widget-grid/spec.md
	 */
	public static function resolve(string $key, array $props, string $language, DateTimeImmutable $now): ?array {
		return match ($key) {
			'login-text'    => self::text(props: $props, language: $language, now: $now),
			'login-notice'  => self::notice(props: $props, language: $language, now: $now),
			'login-links'   => self::links(props: $props, language: $language),
			'login-image'   => self::image(props: $props, language: $language),
			'login-contact' => self::contact(props: $props, language: $language),
			default         => null,
		};
	}//end resolve()

	/**
	 * Whether an address may be linked from the login page: a web address,
	 * a path on this server, a mail address or a phone number.
	 *
	 * @param string $value The trimmed address.
	 *
	 * @return bool True when it may be linked.
	 *
	 * @SuppressWarnings(PHPMD.StaticAccess) - CopyValues holds the login copy's address rule.
	 *
	 * @spec openspec/changes/login-widget-grid/specs/login-widget-grid/spec.md
	 */
	public static function isLink(string $value): bool {
		return CopyValues::isAddress(value: $value) === true
			|| preg_match('#^mailto:[^\s@/]+@[^\s@/]+$#i', $value) === 1
			|| preg_match('#^tel:\+?[0-9 ()-]{3,24}$#i', $value) === 1;
	}//end isLink()

	/**
	 * A text widget: markdown, an optional title, gone after `expires`.
	 *
	 * @param array<array-key, mixed> $props    The props.
	 * @param string                  $language The request's language.
	 * @param DateTimeImmutable       $now      Now.
	 *
	 * @return array<string, string>|null The props.
	 */
	private static function text(array $props, string $language, DateTimeImmutable $now): ?array {
		if (self::isPast(value: ($props['expires'] ?? null), now: $now) === true) {
			return null;
		}

		$markdown = self::markdown(value: ($props['markdown'] ?? null), language: $language);
		if ($markdown === null) {
			return null;
		}

		return self::with(picked: self::picked(values: $props, keys: ['title'], language: $language), key: 'markdown', value: $markdown);
	}//end text()

	/**
	 * A notice: a level, a text and an optional title, shown between `from` and `until`.
	 *
	 * @param array<array-key, mixed> $props    The props.
	 * @param string                  $language The request's language.
	 * @param DateTimeImmutable       $now      Now.
	 *
	 * @return array<string, string>|null The props.
	 */
	private static function notice(array $props, string $language, DateTimeImmutable $now): ?array {
		if (self::isPast(value: ($props['until'] ?? null), now: $now) === true
			|| self::isFuture(value: ($props['from'] ?? null), now: $now) === true
		) {
			return null;
		}

		$picked = self::picked(values: $props, keys: ['title', 'text'], language: $language);
		if (isset($picked['text']) === false) {
			return null;
		}

		$level = ($props['level'] ?? 'info');
		$picked['level'] = in_array($level, self::LEVELS, true) === true ? $level : 'info';
		return $picked;
	}//end notice()

	/**
	 * A links list: an optional title and the links that may be linked.
	 *
	 * @param array<array-key, mixed> $props    The props.
	 * @param string                  $language The request's language.
	 *
	 * @return array<string, mixed>|null The props.
	 */
	private static function links(array $props, string $language): ?array {
		$links = [];
		foreach (self::items(value: ($props['links'] ?? null)) as $link) {
			$picked = self::picked(values: $link, keys: ['label', 'url'], language: $language);
			if (isset($picked['label'], $picked['url']) === true && self::isLink(value: $picked['url']) === true) {
				$links[] = $picked;
			}
		}

		if ($links === []) {
			return null;
		}

		return self::with(picked: self::picked(values: $props, keys: ['title'], language: $language), key: 'links', value: $links);
	}//end links()

	/**
	 * An image: a source on the web or this server, its alternative text, an optional link.
	 *
	 * @param array<array-key, mixed> $props    The props.
	 * @param string                  $language The request's language.
	 *
	 * @return array<string, string>|null The props.
	 *
	 * @SuppressWarnings(PHPMD.StaticAccess) - CopyValues holds the login copy's address rule.
	 */
	private static function image(array $props, string $language): ?array {
		$picked = self::picked(values: $props, keys: ['src', 'alt', 'link'], language: $language);
		if (isset($picked['src']) === false || CopyValues::isAddress(value: $picked['src']) === false) {
			return null;
		}

		if (isset($picked['link']) === true && self::isLink(value: $picked['link']) === false) {
			unset($picked['link']);
		}

		$picked['alt'] = ($picked['alt'] ?? '');
		return $picked;
	}//end image()

	/**
	 * Opening hours and contact: an optional title, hours, phone, email and address.
	 *
	 * @param array<array-key, mixed> $props    The props.
	 * @param string                  $language The request's language.
	 *
	 * @return array<string, mixed>|null The props.
	 */
	private static function contact(array $props, string $language): ?array {
		$hours = [];
		foreach (self::items(value: ($props['hours'] ?? null)) as $row) {
			$picked = self::picked(values: $row, keys: ['days', 'time'], language: $language);
			if (isset($picked['days'], $picked['time']) === true) {
				$hours[] = $picked;
			}
		}

		$picked = self::picked(values: $props, keys: ['title', 'phone', 'email', 'address'], language: $language);
		if (isset($picked['phone']) === true && preg_match('#^\+?[0-9 ()-]{3,24}$#', $picked['phone']) !== 1) {
			unset($picked['phone']);
		}

		if (isset($picked['email']) === true && filter_var($picked['email'], FILTER_VALIDATE_EMAIL) === false) {
			unset($picked['email']);
		}

		if ($hours !== []) {
			$picked['hours'] = $hours;
		}

		if (array_diff_key($picked, ['title' => true]) === []) {
			return null;
		}

		return $picked;
	}//end contact()

	/**
	 * The entries of a list that are themselves maps, at most {@see self::MAX_ITEMS}.
	 *
	 * @param mixed $value The list.
	 *
	 * @return list<array<array-key, mixed>> The entries.
	 */
	private static function items(mixed $value): array {
		if (is_array($value) === false || array_is_list($value) === false) {
			return [];
		}

		return array_slice(array_values(array_filter($value, 'is_array')), 0, self::MAX_ITEMS);
	}//end items()

	/**
	 * Markdown in the page's language, or null when there is none or it is too long.
	 *
	 * @param mixed  $value    A string or a language map.
	 * @param string $language The request's language.
	 *
	 * @return string|null The markdown.
	 */
	private static function markdown(mixed $value, string $language): ?string {
		if (is_array($value) === true) {
			$primary = strtolower((string)preg_replace('/[-_].*$/', '', $language));
			$value = ($value[$language] ?? $value[$primary] ?? null);
		}

		if (is_string($value) === false) {
			return null;
		}

		$value = trim(str_replace("\r\n", "\n", $value));
		if ($value === '' || mb_strlen($value) > self::MAX_MARKDOWN) {
			return null;
		}

		return $value;
	}//end markdown()

	/**
	 * The given keys that have a value in the page's language.
	 *
	 * @param array<array-key, mixed> $values   The entry.
	 * @param list<string>            $keys     The keys.
	 * @param string                  $language The request's language.
	 *
	 * @return array<string, string> The picked values.
	 *
	 * @SuppressWarnings(PHPMD.StaticAccess) - CopyValues holds the login copy's value rules.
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

	/**
	 * The picked values with one more.
	 *
	 * @param array<string, mixed> $picked The values.
	 * @param string               $key    The key.
	 * @param mixed                $value  The value.
	 *
	 * @return array<string, mixed> The values.
	 */
	private static function with(array $picked, string $key, mixed $value): array {
		$picked[$key] = $value;
		return $picked;
	}//end with()

	/**
	 * Whether a date or moment lies before now; false when it is not one.
	 *
	 * @param mixed             $value The configured moment.
	 * @param DateTimeImmutable $now   Now.
	 *
	 * @return bool True when it has passed.
	 */
	private static function isPast(mixed $value, DateTimeImmutable $now): bool {
		$moment = self::moment(value: $value, endOfDay: true);
		return $moment !== null && $moment < $now;
	}//end isPast()

	/**
	 * Whether a date or moment lies after now; false when it is not one.
	 *
	 * @param mixed             $value The configured moment.
	 * @param DateTimeImmutable $now   Now.
	 *
	 * @return bool True when it is still to come.
	 */
	private static function isFuture(mixed $value, DateTimeImmutable $now): bool {
		$moment = self::moment(value: $value, endOfDay: false);
		return $moment !== null && $moment > $now;
	}//end isFuture()

	/**
	 * An ISO date (`2026-12-24`, read as the end or start of that day) or moment, or null.
	 *
	 * @param mixed $value    The configured value.
	 * @param bool  $endOfDay Whether a bare date means its last second.
	 *
	 * @return DateTimeImmutable|null The moment.
	 */
	private static function moment(mixed $value, bool $endOfDay): ?DateTimeImmutable {
		if (is_string($value) === false || preg_match('/^\d{4}-\d{2}-\d{2}([T ][0-9:.]+(Z|[+-]\d{2}:?\d{2})?)?$/', $value) !== 1) {
			return null;
		}

		try {
			$moment = new DateTimeImmutable($value);
		} catch (Exception) {
			return null;
		}

		if (strlen($value) === 10) {
			$moment = $endOfDay === true ? $moment->setTime(23, 59, 59) : $moment->setTime(0, 0);
		}

		return $moment;
	}//end moment()
}//end class
