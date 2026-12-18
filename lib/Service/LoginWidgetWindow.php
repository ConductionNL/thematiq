<?php

/**
 * Thematiq Login Widget Window.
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
 * When a login widget is shown: a text's expiry, a notice's window. A bare ISO
 * date (`2026-12-24`) ends at its last second and starts at its first; a value
 * that is no date or moment sets no bound.
 *
 * @spec openspec/changes/login-widget-grid/specs/login-widget-grid/spec.md
 */
final class LoginWidgetWindow {

	/**
	 * Whether a date or moment lies before now; false when it is not one.
	 *
	 * @param mixed $value The configured moment.
	 * @param DateTimeImmutable $now Now.
	 *
	 * @return bool True when it has passed.
	 *
	 * @spec openspec/changes/login-widget-grid/specs/login-widget-grid/spec.md
	 */
	public static function isPast(mixed $value, DateTimeImmutable $now): bool {
		$moment = self::moment(value: $value, endOfDay: true);
		return $moment !== null && $moment < $now;
	}//end isPast()

	/**
	 * Whether a date or moment lies after now; false when it is not one.
	 *
	 * @param mixed $value The configured moment.
	 * @param DateTimeImmutable $now Now.
	 *
	 * @return bool True when it is still to come.
	 *
	 * @spec openspec/changes/login-widget-grid/specs/login-widget-grid/spec.md
	 */
	public static function isFuture(mixed $value, DateTimeImmutable $now): bool {
		$moment = self::moment(value: $value, endOfDay: false);
		return $moment !== null && $moment > $now;
	}//end isFuture()

	/**
	 * An ISO date (`2026-12-24`, read as the end or start of that day) or moment, or null.
	 *
	 * @param mixed $value The configured value.
	 * @param bool $endOfDay Whether a bare date means its last second.
	 *
	 * @return DateTimeImmutable|null The moment.
	 */
	private static function moment(mixed $value, bool $endOfDay): DateTimeImmutable|null {
		if (self::wellFormed(value: $value) === false) {
			return null;
		}

		$moment = self::parse(value: (string)$value);
		if ($moment === null) {
			return null;
		}

		if (strlen((string)$value) === 10) {
			return self::dayBoundary(moment: $moment, endOfDay: $endOfDay);
		}

		return $moment;
	}//end moment()

	/**
	 * Whether a value is a string shaped like an ISO date or moment.
	 *
	 * @param mixed $value The configured value.
	 *
	 * @return bool True for a well-formed value.
	 */
	private static function wellFormed(mixed $value): bool {
		return is_string($value) === true && preg_match('/^\d{4}-\d{2}-\d{2}([T ][0-9:.]+(Z|[+-]\d{2}:?\d{2})?)?$/', $value) === 1;
	}//end wellFormed()

	/**
	 * Parse an ISO date or moment.
	 *
	 * @param string $value The well-formed value.
	 *
	 * @return DateTimeImmutable|null The moment, or null when it does not parse.
	 */
	private static function parse(string $value): DateTimeImmutable|null {
		try {
			return new DateTimeImmutable($value);
		} catch (Exception) {
			return null;
		}
	}//end parse()

	/**
	 * A bare date's last or first second.
	 *
	 * @param DateTimeImmutable $moment The start of the day.
	 * @param bool $endOfDay Whether the day's last second is wanted.
	 *
	 * @return DateTimeImmutable The moment.
	 */
	private static function dayBoundary(DateTimeImmutable $moment, bool $endOfDay): DateTimeImmutable {
		if ($endOfDay === true) {
			return $moment->setTime(23, 59, 59);
		}

		return $moment->setTime(0, 0);
	}//end dayBoundary()
}//end class
