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

use OCA\Thematiq\AppInfo\Application;
use OCP\IConfig;

/**
 * Reads a bundled own set's `provenance` (written by {@see GalleryInstallService}) and
 * `source` (written by {@see MultiBrandImportService}) back in the shapes those write,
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
	 * @param IConfig $config For this server's multi-brand source records.
	 */
	public function __construct(
		private readonly IConfig $config,
	) {
	}//end __construct()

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
			if (is_string($value) === true && preg_match($pattern, $value) === 1) {
				$provenance[$field] = $value;
			}
		}

		if (isset($provenance['galleryId']) === false) {
			return null;
		}

		return $provenance;
	}//end provenance()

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
	public function source(array $set): ?array {
		$raw = ($set['source'] ?? null);
		if (is_array($raw) === false) {
			return null;
		}

		$id = ($raw['id'] ?? null);
		$brand = ($raw['brand'] ?? null);
		$idKnown = (is_string($id) === true && is_array($this->sourceRecords()[$id] ?? null) === true);
		// A brand key is the source's own theme id or class name: any text without control characters.
		$brandValid = (is_string($brand) === true && $brand !== '' && preg_match('/[\x00-\x1F\x7F]/', $brand) === 0);
		if ($idKnown === false || $brandValid === false) {
			return null;
		}

		return ['id' => $id, 'brand' => $brand];
	}//end source()

	/**
	 * This server's multi-brand source records, as {@see MultiBrandImportService::records()} stores them.
	 *
	 * @return array<array-key, mixed> Source id to record.
	 */
	private function sourceRecords(): array {
		$decoded = json_decode($this->config->getAppValue(Application::APP_ID, MultiBrandImportService::SOURCES_KEY, '{}'), true);

		return (array)$decoded;
	}//end sourceRecords()
}//end class
