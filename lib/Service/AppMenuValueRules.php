<?php

/**
 * Apps menu value rules.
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
 * @spec openspec/specs/apps-menu-settings/spec.md#requirement-menu-settings-are-checked-before-they-are-stored
 */

declare(strict_types=1);

namespace OCA\Thematiq\Service;

/**
 * Checks one apps menu value against its key's rule. Split from AppMenuSettings,
 * which keeps the lists of keys, choices and ranges.
 *
 * @spec openspec/specs/apps-menu-settings/spec.md#requirement-menu-settings-are-checked-before-they-are-stored
 */
final class AppMenuValueRules {

	/**
	 * Constructor.
	 *
	 * @param array<int, string>|null $known The entry keys a list may name, or null for any well-formed key.
	 */
	public function __construct(
		private readonly array|null $known,
	) {
	}//end __construct()

	/**
	 * One value checked against its key's rule.
	 *
	 * @param string $key The setting.
	 * @param mixed $value The value.
	 *
	 * @return mixed The clean value, or null when it is not allowed.
	 *
	 * @spec openspec/specs/apps-menu-settings/spec.md#requirement-menu-settings-are-checked-before-they-are-stored
	 */
	public function check(string $key, mixed $value): mixed {
		if ($this->isScalarKey(key: $key) === true) {
			return $this->scalar(key: $key, value: $value);
		}

		if (is_array($value) === false) {
			return null;
		}

		return $this->listValue(key: $key, value: $value);
	}//end check()

	/**
	 * One list value checked against its key's rule.
	 *
	 * @param string $key The setting.
	 * @param array<mixed> $value The list as sent.
	 *
	 * @return array<mixed>|null The clean list, or null when it is not allowed.
	 *
	 * @SuppressWarnings(PHPMD.StaticAccess) - AppMenuExternalApp and AppMenuOrder hold the pure value rules.
	 */
	private function listValue(string $key, array $value): array|null {
		if ($key === 'externalApps') {
			return AppMenuExternalApp::cleanList(apps: $value);
		}

		$keys = $this->knownKeys(value: $value);
		if ($key === 'pinned') {
			return array_slice($keys, 0, AppMenuSettings::MAX_PINNED);
		}

		return $keys;
	}//end listValue()

	/**
	 * Whether a setting holds one choice, number or switch rather than a list.
	 *
	 * @param string $key The setting.
	 *
	 * @return bool True for a choice, number or switch.
	 */
	private function isScalarKey(string $key): bool {
		return isset(AppMenuSettings::CHOICES[$key]) === true || isset(AppMenuSettings::RANGES[$key]) === true
			|| in_array($key, AppMenuSettings::SWITCHES, true) === true;
	}//end isScalarKey()

	/**
	 * One choice, number or switch checked against its key's rule.
	 *
	 * @param string $key The setting.
	 * @param mixed $value The value.
	 *
	 * @return mixed The clean value, or null when it is not allowed.
	 */
	private function scalar(string $key, mixed $value): mixed {
		if (isset(AppMenuSettings::CHOICES[$key]) === true) {
			return $this->choice(choices: AppMenuSettings::CHOICES[$key], value: $value);
		}

		if (isset(AppMenuSettings::RANGES[$key]) === true) {
			return $this->number(value: $value, range: AppMenuSettings::RANGES[$key]);
		}

		return $this->toggle(value: $value);
	}//end scalar()

	/**
	 * A value that is one of the allowed choices, or null.
	 *
	 * @param array<int, string> $choices The allowed choices.
	 * @param mixed $value The value.
	 *
	 * @return string|null The choice, or null when it is not allowed.
	 */
	private function choice(array $choices, mixed $value): string|null {
		if (is_string($value) === true && in_array($value, $choices, true) === true) {
			return $value;
		}

		return null;
	}//end choice()

	/**
	 * A switch as true or false, or null when the value is not a switch value.
	 *
	 * @param mixed $value The value.
	 *
	 * @return bool|null The switch, or null when it is not allowed.
	 */
	private function toggle(mixed $value): bool|null {
		return match ($value) {
			true, 'true', '1', 1 => true,
			false, 'false', '0', 0 => false,
			default => null,
		};
	}//end toggle()

	/**
	 * The well-formed entry keys of a list that the list may name.
	 *
	 * @param array<mixed> $value The list as sent.
	 *
	 * @return array<int, string> The entry keys.
	 *
	 * @SuppressWarnings(PHPMD.StaticAccess) - AppMenuExternalApp and AppMenuOrder hold the pure value rules.
	 */
	private function knownKeys(array $value): array {
		return array_values(
			array_filter(
				AppMenuOrder::clean(keys: $value),
				fn (string $entry): bool => $this->known === null || in_array($entry, $this->known, true) === true
			)
		);
	}//end knownKeys()

	/**
	 * A whole number inside a range, or null.
	 *
	 * @param mixed $value The value.
	 * @param array{0: int, 1: int} $range The lowest and highest allowed.
	 *
	 * @return int|null The number.
	 */
	private function number(mixed $value, array $range): int|null {
		$number = filter_var($value, FILTER_VALIDATE_INT);
		if (is_int($number) === true && $number >= $range[0] && $number <= $range[1]) {
			return $number;
		}

		return null;
	}//end number()
}//end class
