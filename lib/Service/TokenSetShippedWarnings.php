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

/**
 * The audit warnings of a shipped set, from the local cache or the stored
 * audits when the set's inputs are unchanged. Split from TokenSetService.
 *
 * @spec openspec/specs/token-sets/spec.md#requirement-incomplete-sets-are-surfaced-in-the-admin-dropdown
 */
final class TokenSetShippedWarnings {

	/**
	 * Constructor.
	 *
	 * @param TokenSetWarningsCache $cache The local cache of the warnings, and their key.
	 * @param TokenSetAudits $audits The contrast, vocabulary and typeface audits.
	 */
	public function __construct(
		private readonly TokenSetWarningsCache $cache,
		private readonly TokenSetAudits $audits,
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
		$key = $this->cache->key(set: $set);
		$cached = $this->cache->get(key: $key);
		if (is_array($cached) === true) {
			$this->audits->stored()?->keep(key: $key, warnings: $cached);
			return $cached;
		}

		return $this->measured(set: $set, key: $key);
	}//end warnings()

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

		$this->cache->put(key: $key, warnings: $warnings);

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
