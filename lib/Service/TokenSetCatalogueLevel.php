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
		$measure = fn (): ?string => $this->audits->audit()->computeCachedWcagLevel(
			cache: $this->wcagCache,
			appPath: $appPath,
			tokenSetId: $entry['id'],
			tokenSetMeta: $entry
		);
		$store = $this->audits->stored();
		if ($store === null || ($entry['custom'] ?? false) === true || str_starts_with((string)$entry['id'], 'custom-') === true) {
			return $measure();
		}

		$key = 'wcag-' . $entry['id'] . '-' . md5(
			(string)json_encode([$this->setFiles->appManager->getAppVersion('thematiq'), $entry])
		);
		$stored = $store->get(appPath: $appPath, key: $key);
		if (is_string($stored[0] ?? null) === true) {
			return $stored[0];
		}

		$level = $measure();
		if ($level !== null) {
			$store->put(key: $key, warnings: [$level]);
		}

		return $level;
	}//end level()
}//end class
