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
	 * @param mixed             $value The configured moment.
	 * @param DateTimeImmutable $now   Now.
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
	 * @param mixed             $value The configured moment.
	 * @param DateTimeImmutable $now   Now.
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
			if ($endOfDay === true) {
				return $moment->setTime(23, 59, 59);
			}

			return $moment->setTime(0, 0);
		}

		return $moment;
	}//end moment()
}//end class
