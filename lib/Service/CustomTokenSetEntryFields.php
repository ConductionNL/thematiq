<?php

/**
 * The descriptive and optional fields of a custom token set's manifest entry.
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
 * @spec openspec/specs/custom-token-sets/spec.md
 */

declare(strict_types=1);

namespace OCA\Thematiq\Service;

/**
 * The descriptive and optional fields of a custom token set's manifest
 * entry. It holds no state and touches no storage.
 *
 * @spec openspec/specs/custom-token-sets/spec.md
 */
final class CustomTokenSetEntryFields {
	/**
	 * The description a set is listed with: the given one, or one naming the set.
	 *
	 * @param string $description The given description, possibly empty.
	 * @param string $displayName The admin display name.
	 *
	 * @return string
	 *
	 * @spec openspec/specs/custom-token-sets/spec.md
	 */
	public function describe(string $description, string $displayName): string {
		if ($description === '') {
			return 'Custom token set: ' . $displayName;
		}

		return $description;
	}//end describe()

	/**
	 * Add the fields a caller may leave out to a manifest entry.
	 *
	 * The design system is the one the set was MADE from, when the caller knows it. Without it
	 * every custom set resolved to `nldesign`, so a theme saved from the stock Nextcloud set came
	 * back with the whole NL Design System layer on top of it. Left unset when the caller has no
	 * opinion (an upload of an unknown document), which still resolves to `nldesign` downstream.
	 *
	 * @param array<string, mixed> $entry The manifest entry.
	 * @param array<string, mixed> $optional The optional fields: version, importWarnings, designSystem and origin.
	 *
	 * @return array<string, mixed> The entry with the given optional fields.
	 *
	 * @spec openspec/specs/custom-token-sets/spec.md
	 */
	public function withOptionalFields(array $entry, array $optional): array {
		if ($optional['version'] !== null) {
			$entry['version'] = $optional['version'];
		}

		if ($optional['importWarnings'] !== []) {
			$entry['importWarnings'] = $optional['importWarnings'];
		}

		if ($this->isFilled(value: $optional['designSystem']) === true) {
			$entry['design_system'] = $optional['designSystem'];
		}

		if ($optional['origin'] !== null) {
			$entry['origin'] = $optional['origin'];
		}

		return $entry;
	}//end withOptionalFields()

	/**
	 * Whether an optional field has a value.
	 *
	 * @param mixed $value The field.
	 *
	 * @return bool True when it is neither null nor an empty text.
	 */
	private function isFilled(mixed $value): bool {
		return $value !== null && $value !== '';
	}//end isFilled()
}//end class
