<?php

/**
 * NL Design Token Set shipped-set warnings.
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
 * The audit warnings of a shipped set, from the local cache or the stored
 * audits when the set's inputs are unchanged. Split from TokenSetService.
 *
 * @spec openspec/specs/token-sets/spec.md#requirement-incomplete-sets-are-surfaced-in-the-admin-dropdown
 */
final class TokenSetShippedWarnings {

	/**
	 * TTL (seconds) for a shipped set's cached warnings. The key changes with
	 * the app version and the set's own CSS; the TTL bounds how long an edit to
	 * a shared design-system file, which the key does not cover, goes unseen.
	 */
	private const WARNINGS_CACHE_TTL = 3600;

	/**
	 * Constructor.
	 *
	 * @param TokenSetFiles $setFiles The app manager and the set file reader.
	 * @param TokenSetAudits $audits The contrast, vocabulary and typeface audits.
	 * @param ICache $cache The local cache of the warnings.
	 */
	public function __construct(
		private readonly TokenSetFiles $setFiles,
		private readonly TokenSetAudits $audits,
		private readonly ICache $cache,
	) {
	}//end __construct()

	/**
	 * The warnings of a shipped set, from the local cache when its inputs are
	 * unchanged, else from the stored audits, else from a fresh audit.
	 *
	 * @param ListedTokenSet $set The set: its id, app path, merged manifest metadata and entry so far.
	 *
	 * @return array<int, mixed> The set's warnings, contrast first.
	 *
	 * @spec openspec/specs/token-sets/spec.md#requirement-incomplete-sets-are-surfaced-in-the-admin-dropdown
	 */
	public function warnings(ListedTokenSet $set): array {
		$key = $this->cacheKey(set: $set);
		$cached = $this->cache->get(key: $key);
		if (is_array($cached) === true) {
			$this->audits->stored()?->keep(key: $key, warnings: $cached);
			return $cached;
		}

		return $this->measured(set: $set, key: $key);
	}//end warnings()

	/**
	 * The key covering the app version, the set's CSS fingerprint, its design
	 * system, theming and metadata.
	 *
	 * @param ListedTokenSet $set The set.
	 *
	 * @return string The cache key.
	 *
	 * @spec openspec/specs/token-sets/spec.md
	 */
	private function cacheKey(ListedTokenSet $set): string {
		$fingerprint = $this->setFiles->files->fingerprint(appPath: $set->appPath, name: 'css/tokens/' . $set->id . '.css', store: $this->setFiles->store);
		$inputs = [
			$this->setFiles->appManager->getAppVersion('thematiq'),
			$fingerprint,
			$set->entry['design_system'],
			($set->entry['theming'] ?? []),
			$set->meta,
		];

		return $set->id . '-' . md5((string)json_encode($inputs));
	}//end cacheKey()

	/**
	 * The warnings from the stored audits, or a fresh audit, then cached.
	 *
	 * @param ListedTokenSet $set The set.
	 * @param string $key The cache key.
	 *
	 * @return array<int, mixed> The set's warnings.
	 *
	 * @spec openspec/specs/token-sets/spec.md
	 */
	private function measured(ListedTokenSet $set, string $key): array {
		$warnings = $this->audits->stored()?->get(appPath: $set->appPath, key: $key);
		if ($warnings === null) {
			$warnings = $this->audit(set: $set);
			$this->audits->stored()?->put(key: $key, warnings: $warnings);
		}

		$this->cache->set(key: $key, value: $warnings, ttl: self::WARNINGS_CACHE_TTL);

		return $warnings;
	}//end measured()

	/**
	 * Run the contrast, vocabulary and typeface audits for a shipped set.
	 *
	 * @param ListedTokenSet $set The set.
	 *
	 * @return array<int, mixed> The set's warnings, contrast first.
	 *
	 * @spec openspec/specs/token-sets/spec.md#requirement-a-set-says-when-its-typeface-cannot-be-served
	 */
	private function audit(ListedTokenSet $set): array {
		$contrast = $this->audits->audit()->warningsFor(
			appPath: $set->appPath,
			id: $set->id,
			designSystem: $set->entry['design_system'],
			theming: ($set->entry['theming'] ?? [])
		);
		$vocabulary = $this->audits->vocabularyAudit()->warningsFor(appPath: $set->appPath, id: $set->id, meta: $set->meta);
		$typeface = $this->audits->fontAudit()->warningsFor(appPath: $set->appPath, id: $set->id, meta: $set->meta);

		return array_merge($contrast, $vocabulary, $typeface);
	}//end audit()
}//end class
