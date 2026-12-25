<?php

/**
 * Thematiq token sets: the WCAG level of a catalogue entry.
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
 * @spec openspec/specs/token-sets/spec.md
 */

declare(strict_types=1);

namespace OCA\Thematiq\Service;

use OCP\ICache;

/**
 * Measures, or reads back from the stores, the WCAG level of one catalogue entry.
 * Split from TokenSetService to keep each class small.
 *
 * @spec openspec/specs/token-sets/spec.md
 */
final class TokenSetCatalogueLevel {

	/**
	 * Constructor.
	 *
	 * @param TokenSetAudits $audits The audits and the stored results.
	 * @param TokenSetFiles $setFiles The app manager and the set file reader.
	 * @param ICache $wcagCache The distributed cache of the level, by set id.
	 */
	public function __construct(
		private readonly TokenSetAudits $audits,
		private readonly TokenSetFiles $setFiles,
		private readonly ICache $wcagCache,
	) {
	}//end __construct()

	/**
	 * The WCAG level of one catalogue entry.
	 *
	 * From the distributed cache as before; for a shipped set, on a miss, from
	 * the levels AuditWarningsStore keeps in app data for the same entry and
	 * the same app files, before measuring again. Without a distributed cache
	 * Nextcloud hands out a NullCache, and every catalogue read then measured
	 * the contrast of every shipped set: nearly the whole request. Uploaded
	 * sets live outside the app files the store fingerprints, so they keep
	 * the cache-only path.
	 *
	 * @param string $appPath The app root.
	 * @param array<string, mixed> $entry The catalogue entry, as getAvailableTokenSets() lists it.
	 *
	 * @return string|null One of `AAA`, `AA`, `fail`, or null when the set has no level.
	 *
	 * @spec openspec/specs/token-sets/spec.md
	 */
	public function level(string $appPath, array $entry): ?string {
		$measure = fn () => $this->measured(appPath: $appPath, entry: $entry);
		$store = $this->audits->stored();
		if ($store === null || $this->isUploaded(entry: $entry) === true) {
			return $measure();
		}

		$key = $this->storeKey(entry: $entry);
		$stored = $store->get(appPath: $appPath, key: $key);
		if (is_string($stored[0] ?? null) === true) {
			return $stored[0];
		}

		return $this->remember(store: $store, slot: ['key' => $key, 'level' => $measure()]);
	}//end level()

	/**
	 * Measure a set's level, through the in-request cache.
	 *
	 * @param string $appPath The app root.
	 * @param array<string, mixed> $entry The catalogue entry.
	 *
	 * @return string|null The level.
	 */
	private function measured(string $appPath, array $entry): ?string {
		return $this->audits->audit()->computeCachedWcagLevel(
			cache: $this->wcagCache,
			appPath: $appPath,
			tokenSetId: $entry['id'],
			tokenSetMeta: $entry
		);
	}//end measured()

	/**
	 * Keep a freshly measured level in app data, so the next miss reads it back.
	 *
	 * @param AuditWarningsStore $store The app-data store.
	 * @param array{key: string, level: string|null} $slot The key and the measured level (null is not kept).
	 *
	 * @return string|null The level.
	 */
	private function remember(AuditWarningsStore $store, array $slot): ?string {
		if ($slot['level'] !== null) {
			$store->put(key: $slot['key'], warnings: [$slot['level']]);
		}

		return $slot['level'];
	}//end remember()

	/**
	 * Whether a catalogue entry is an uploaded (custom) set rather than a shipped one.
	 *
	 * @param array<string, mixed> $entry The catalogue entry.
	 *
	 * @return bool True for an uploaded set.
	 */
	private function isUploaded(array $entry): bool {
		return ($entry['custom'] ?? false) === true || str_starts_with((string)$entry['id'], 'custom-') === true;
	}//end isUploaded()

	/**
	 * The app-data key of a shipped set's level: its id, plus the app version and the entry it was measured for.
	 *
	 * @param array<string, mixed> $entry The catalogue entry.
	 *
	 * @return string The key.
	 */
	private function storeKey(array $entry): string {
		return 'wcag-' . $entry['id'] . '-' . md5(
			(string)json_encode([$this->setFiles->appManager->getAppVersion('thematiq'), $entry])
		);
	}//end storeKey()
}//end class
