<?php

/**
 * The local cache of a shipped token set's audit warnings.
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
 * @spec openspec/specs/token-sets/spec.md#requirement-incomplete-sets-are-surfaced-in-the-admin-dropdown
 */

declare(strict_types=1);

namespace OCA\Thematiq\Service;

use OCP\ICache;

/**
 * Keys and keeps the audit warnings of a shipped set. Split from TokenSetShippedWarnings.
 *
 * @spec openspec/specs/token-sets/spec.md#requirement-incomplete-sets-are-surfaced-in-the-admin-dropdown
 */
final class TokenSetWarningsCache {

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
	 * @param ICache $cache The local cache of the warnings.
	 */
	public function __construct(
		private readonly TokenSetFiles $setFiles,
		private readonly ICache $cache,
	) {
	}//end __construct()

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
	public function key(ListedTokenSet $set): string {
		$fingerprint = $this->setFiles->files->fingerprint(appPath: $set->appPath, name: 'css/tokens/' . $set->id . '.css', store: $this->setFiles->store);
		$inputs = [
			$this->setFiles->appManager->getAppVersion('thematiq'),
			$fingerprint,
			$set->entry['design_system'],
			($set->entry['theming'] ?? []),
			$set->meta,
		];

		return $set->id . '-' . md5((string)json_encode($inputs));
	}//end key()

	/**
	 * The cached warnings of a key.
	 *
	 * @param string $key The cache key.
	 *
	 * @return mixed The warnings, or a non-array when none are cached.
	 *
	 * @spec openspec/specs/token-sets/spec.md
	 */
	public function get(string $key): mixed {
		return $this->cache->get(key: $key);
	}//end get()

	/**
	 * Cache the warnings of a key.
	 *
	 * @param string $key The cache key.
	 * @param array<int, mixed> $warnings The warnings.
	 *
	 * @return void
	 *
	 * @spec openspec/specs/token-sets/spec.md
	 */
	public function put(string $key, array $warnings): void {
		$this->cache->set(key: $key, value: $warnings, ttl: self::WARNINGS_CACHE_TTL);
	}//end put()
}//end class
