<?php

/**
 * The extends chain of a token set, read from an app's token-sets.json.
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
 * @spec openspec/changes/token-set-inheritance/tasks.md#task-3.1
 */

declare(strict_types=1);

namespace OCA\Thematiq\Service;

/**
 * Resolves `extends` straight from the manifest file, with the same rules as
 * TokenSetChain (a known, other set; cycle-safe; at most TokenSetChain::MAX_DEPTH
 * ancestors), for the generators and audits that run without the app container.
 *
 * @spec openspec/changes/token-set-inheritance/tasks.md#task-3.1
 */
final class ManifestTokenSetChain {

	/**
	 * The set and its ancestors, root first, the set itself last.
	 *
	 * @param string $appPath The app root.
	 * @param string $setId The token set id.
	 *
	 * @return array<int, string> The chain; always contains at least the set.
	 *
	 * @spec openspec/changes/token-set-inheritance/tasks.md#task-3.1
	 */
	public function members(string $appPath, string $setId): array {
		$parents = $this->parentMap(appPath: $appPath);
		$chain = [$setId];
		$current = $setId;
		for ($depth = 0; $depth < TokenSetChain::MAX_DEPTH; $depth++) {
			$parent = ($parents[$current] ?? null);
			if (is_string($parent) === false || array_key_exists($parent, $parents) === false || in_array($parent, $chain, true) === true) {
				break;
			}

			array_unshift($chain, $parent);
			$current = $parent;
		}

		return $chain;
	}//end members()

	/**
	 * Each manifest set id with the id it extends (or null).
	 *
	 * @param string $appPath The app root.
	 *
	 * @return array<string, mixed> The parent per set id.
	 *
	 * @spec openspec/changes/token-set-inheritance/tasks.md#task-3.1
	 */
	private function parentMap(string $appPath): array {
		$parents = [];
		foreach ((new TokenSetManifestFile())->entries(appPath: $appPath) as $entry) {
			if (is_array($entry) === true && is_string($entry['id'] ?? null) === true) {
				$parents[$entry['id']] = ($entry['extends'] ?? null);
			}
		}

		return $parents;
	}//end parentMap()
}//end class
