<?php

/**
 * Counts what a configuration bundle adds, changes and removes in one section.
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
 * @spec openspec/specs/config-portability/spec.md#requirement-the-panel-previews-an-upload-before-it-applies
 */

declare(strict_types=1);

namespace OCA\Thematiq\Service;

/**
 * Compares the values of one section as they are with what a bundle writes,
 * by content: key order and object-or-array shape do not count as a change.
 * It only reads.
 *
 * @spec openspec/specs/config-portability/spec.md#requirement-the-panel-previews-an-upload-before-it-applies
 */
final class SectionChangeCounter {

	/**
	 * Count a section's changes when the bundle carries it; an absent section is left alone.
	 *
	 * @param string $section The section.
	 * @param array<array-key, mixed> $before The values as they are.
	 * @param array<array-key, mixed>|null $after The values the bundle writes, or null when absent.
	 *
	 * @return array<string, mixed>|null The change, or null when nothing changes.
	 *
	 * @spec openspec/specs/config-portability/spec.md#requirement-the-panel-previews-an-upload-before-it-applies
	 */
	public function countedIfPresent(string $section, array $before, ?array $after): ?array {
		if ($after === null) {
			return null;
		}

		return $this->counted(section: $section, before: $before, after: $after);
	}//end countedIfPresent()

	/**
	 * Count the keys a section adds, changes and removes.
	 *
	 * @param string $section The section.
	 * @param array<array-key, mixed> $before The values as they are.
	 * @param array<array-key, mixed> $after The values the bundle writes.
	 * @param bool $removes Whether a key missing from the bundle is removed.
	 *
	 * @return array<string, mixed>|null The change, or null when nothing changes.
	 *
	 * @SuppressWarnings(PHPMD.BooleanArgumentFlag) - Own sets are the one section an import never removes from.
	 *
	 * @spec openspec/specs/config-portability/spec.md#requirement-the-panel-previews-an-upload-before-it-applies
	 */
	public function counted(string $section, array $before, array $after, bool $removes = true): array|null {
		$added = count(array_diff_key($after, $before));
		$removed = 0;
		if ($removes === true) {
			$removed = count(array_diff_key($before, $after));
		}

		$changed = $this->changedCount(before: $before, after: $after);
		if (($added + $changed + $removed) === 0) {
			return null;
		}

		return ['section' => $section, 'added' => $added, 'changed' => $changed, 'removed' => $removed];
	}//end counted()

	/**
	 * Count the keys present on both sides whose value differs.
	 *
	 * @param array<array-key, mixed> $before The values as they are.
	 * @param array<array-key, mixed> $after The values the bundle writes.
	 *
	 * @return int The number of changed keys.
	 */
	private function changedCount(array $before, array $after): int {
		$changed = 0;
		foreach (array_intersect_key($after, $before) as $key => $value) {
			if ($this->canonical(value: $value) !== $this->canonical(value: $before[$key])) {
				$changed++;
			}
		}

		return $changed;
	}//end changedCount()

	/**
	 * A value as a string that does not depend on key order.
	 *
	 * @param mixed $value The value.
	 *
	 * @return string The value, JSON-encoded with its keys sorted.
	 */
	private function canonical(mixed $value): string {
		if (is_object($value) === true) {
			$value = get_object_vars($value);
		}

		if (is_array($value) === true) {
			ksort($value);
			$value = array_map(fn ($item): string => $this->canonical(value: $item), $value);
		}

		return (string)json_encode($value, JSON_UNESCAPED_SLASHES);
	}//end canonical()
}//end class
