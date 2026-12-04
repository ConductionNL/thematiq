<?php

/**
 * Where an own token set in a configuration bundle came from.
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
 * @spec openspec/specs/config-portability/spec.md
 */

declare(strict_types=1);

namespace OCA\Thematiq\Service;

/**
 * Reads a bundled own set's `provenance` (written by {@see GalleryInstallService}) and
 * `source` (written by {@see MultiBrandImportService}) back in the shapes those write,
 * so an import keeps them without storing whatever a bundle puts there.
 *
 * @spec openspec/specs/config-portability/spec.md
 */
final class CustomTokenSetLineage {

	/**
	 * The provenance fields and the pattern each must match; a field that does not is dropped.
	 *
	 * @var array<string, string>
	 */
	private const PROVENANCE_FIELDS = [
		'galleryId' => '/^[a-z0-9]+(-[a-z0-9]+)*$/',
		'sourceUrl' => '#^https://\S+$#',
		'licence' => '/^[A-Za-z0-9.+-]+( (AND|OR|WITH) [A-Za-z0-9.+-]+)*$/',
		'sha256' => '/^[a-f0-9]{64}$/',
		'installedOn' => '/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}Z$/',
	];

	/**
	 * The longest value a field keeps.
	 *
	 * @var int
	 */
	private const MAX_LENGTH = 2048;

	/**
	 * The gallery entry an installed set came from, with the fields that are well formed.
	 *
	 * @param array<string, mixed> $set The raw bundled set.
	 *
	 * @return array<string, string>|null The provenance, or null without a valid gallery id.
	 *
	 * @spec openspec/specs/config-portability/spec.md
	 */
	public function provenance(array $set): ?array {
		$raw = ($set['provenance'] ?? null);
		if (is_array($raw) === false) {
			return null;
		}

		$provenance = [];
		foreach (self::PROVENANCE_FIELDS as $field => $pattern) {
			$value = ($raw[$field] ?? null);
			if ($this->isShortString(value: $value) === true && preg_match($pattern, $value) === 1) {
				$provenance[$field] = $value;
			}
		}

		if (isset($provenance['galleryId']) === false) {
			return null;
		}

		return $provenance;
	}//end provenance()

	/**
	 * The multi-brand source and brand a set was imported from.
	 *
	 * @param array<string, mixed> $set The raw bundled set.
	 *
	 * @return array{id: string, brand: string}|null The source, or null when it is not well formed.
	 *
	 * @spec openspec/specs/config-portability/spec.md
	 */
	public function source(array $set): ?array {
		$raw = ($set['source'] ?? null);
		if (is_array($raw) === false) {
			return null;
		}

		$id = ($raw['id'] ?? null);
		$brand = ($raw['brand'] ?? null);
		$idValid = (is_string($id) === true && strlen($id) <= 64 && preg_match('/^[a-z0-9]+(-[a-z0-9]+)*$/', $id) === 1);
		// A brand key is the source's own theme id or class name: any text without control characters.
		$brandValid = ($this->isShortString(value: $brand) === true && $brand !== '' && preg_match('/[\x00-\x1F\x7F]/', $brand) === 0);
		if ($idValid === false || $brandValid === false) {
			return null;
		}

		return ['id' => $id, 'brand' => $brand];
	}//end source()

	/**
	 * Whether a value is a string no longer than MAX_LENGTH.
	 *
	 * @param mixed $value The value.
	 *
	 * @return bool
	 *
	 * @psalm-assert-if-true string $value
	 * @phpstan-assert-if-true string $value
	 */
	private function isShortString(mixed $value): bool {
		return is_string($value) === true && strlen($value) <= self::MAX_LENGTH;
	}//end isShortString()
}//end class
