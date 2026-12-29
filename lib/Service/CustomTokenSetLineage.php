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

use OCA\Thematiq\Kernel\Contracts\AppIdentity;
use OCP\App\IAppManager;
use OCP\IConfig;

/**
 * Reads a bundled own set's `design_system`, `provenance` (written by {@see GalleryInstallService})
 * and `source` (written by {@see MultiBrandImportService}) back in the shapes the app writes,
 * so an import keeps them without storing whatever a bundle puts there.
 *
 * @spec openspec/specs/config-portability/spec.md
 */
final class CustomTokenSetLineage {

	/**
	 * The provenance fields and the pattern each must match, the gallery's own where it has one;
	 * a field that does not match is dropped.
	 *
	 * @var array<string, string>
	 */
	private const PROVENANCE_FIELDS = [
		'galleryId' => GalleryEntryValidator::PATTERNS['id'],
		'sourceUrl' => GalleryEntryValidator::PATTERNS['sourceUrl'],
		'licence' => GalleryEntryValidator::PATTERNS['licence'],
		'sha256' => GalleryEntryValidator::PATTERNS['sha256'],
		'installedOn' => '/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}Z$/',
	];

	/**
	 * Constructor.
	 *
	 * @param IAppManager $appManager For the app path of the design systems manifest.
	 * @param IConfig $config For this server's multi-brand source records.
	 */
	public function __construct(
		private readonly IAppManager $appManager,
		private readonly IConfig $config,
	) {
	}//end __construct()

	/**
	 * The design system the set names, when the app ships it.
	 *
	 * @param array<string, mixed> $set The raw bundled set.
	 *
	 * @return string|null The design-system id, or null.
	 *
	 * @spec openspec/specs/config-portability/spec.md
	 */
	public function designSystem(array $set): ?string {
		$designSystem = ($set['design_system'] ?? null);
		if (is_string($designSystem) === true && in_array($designSystem, $this->shippedDesignSystemIds(), true) === true) {
			return $designSystem;
		}

		return null;
	}//end designSystem()

	/**
	 * The gallery entry an installed set came from, with the fields that are well formed.
	 *
	 * @param array<string, mixed> $set The raw bundled set.
	 *
	 * @return array<string, string>|null The provenance, or null without a valid gallery id.
	 *
	 * @spec openspec/specs/config-portability/spec.md
	 */
	public function provenance(array $set): array|null {
		$raw = ($set['provenance'] ?? null);
		if (is_array($raw) === false) {
			return null;
		}

		$provenance = $this->wellFormedFields(raw: $raw);
		if (isset($provenance['galleryId']) === false) {
			return null;
		}

		return $provenance;
	}//end provenance()

	/**
	 * The provenance fields of a raw entry that match their pattern.
	 *
	 * @param array<mixed> $raw The raw provenance entry.
	 *
	 * @return array<string, string> The well formed fields.
	 */
	private function wellFormedFields(array $raw): array {
		$provenance = [];
		foreach (self::PROVENANCE_FIELDS as $field => $pattern) {
			$value = ($raw[$field] ?? null);
			if (is_string($value) === true && preg_match($pattern, $value) === 1) {
				$provenance[$field] = $value;
			}
		}

		return $provenance;
	}//end wellFormedFields()

	/**
	 * The multi-brand source and brand a set was imported from, when this server has that source.
	 * The source records do not travel in a bundle, and a set linked to a source this server
	 * does not have would offer an update that can only fail.
	 *
	 * @param array<string, mixed> $set The raw bundled set.
	 *
	 * @return array{id: string, brand: string}|null The source, or null when it is unknown or not well formed.
	 *
	 * @spec openspec/specs/config-portability/spec.md
	 */
	public function source(array $set): array|null {
		$raw = ($set['source'] ?? null);
		if (is_array($raw) === false) {
			return null;
		}

		$id = ($raw['id'] ?? null);
		$brand = ($raw['brand'] ?? null);
		if ($this->isKnownSource(id: $id) === false || $this->isValidBrand(brand: $brand) === false) {
			return null;
		}

		return ['id' => $id, 'brand' => $brand];
	}//end source()

	/**
	 * Whether the id names a source record this server has.
	 *
	 * @param mixed $id The raw source id.
	 *
	 * @return bool True when known.
	 */
	private function isKnownSource(mixed $id): bool {
		return (is_string($id) === true && is_array($this->sourceRecords()[$id] ?? null) === true);
	}//end isKnownSource()

	/**
	 * Whether the brand key is any non-empty text without control characters.
	 * A brand key is the source's own theme id or class name.
	 *
	 * @param mixed $brand The raw brand key.
	 *
	 * @return bool True when valid.
	 */
	private function isValidBrand(mixed $brand): bool {
		return (is_string($brand) === true && $brand !== '' && preg_match('/[\x00-\x1F\x7F]/', $brand) === 0);
	}//end isValidBrand()

	/**
	 * This server's multi-brand source records, as {@see MultiBrandImportService::records()} stores them.
	 *
	 * @return array<array-key, mixed> Source id to record.
	 */
	private function sourceRecords(): array {
		$decoded = json_decode($this->config->getAppValue(AppIdentity::APP_ID, MultiBrandImportService::SOURCES_KEY, '{}'), true);

		return (array)$decoded;
	}//end sourceRecords()

	/**
	 * The ids of the design systems the app ships, from its design-systems.json.
	 *
	 * @return array<int, string> The ids; empty when the manifest is missing or unreadable.
	 */
	private function shippedDesignSystemIds(): array {
		$path = $this->appManager->getAppPath(AppIdentity::APP_ID) . '/design-systems.json';
		$manifest = [];
		if (is_file($path) === true) {
			$manifest = json_decode((string)file_get_contents($path), true);
		}

		$ids = array_column(array_filter((array)$manifest, 'is_array'), 'id');

		return array_values(array_filter($ids, 'is_string'));
	}//end shippedDesignSystemIds()
}//end class
