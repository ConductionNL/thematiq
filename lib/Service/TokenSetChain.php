<?php

/**
 * The parent chain of a token set.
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
 * @spec openspec/specs/token-set-inheritance/spec.md
 */

declare(strict_types=1);

namespace OCA\Thematiq\Service;

/**
 * Resolves the `extends` chain of a token set, root first.
 *
 * A set may declare `"extends": "<parent set id>"` in token-sets.json. The
 * chain is the set's ancestors followed by the set itself, so a caller emits
 * the layers of every member in that order and the child's own layer wins.
 *
 * The chain is cycle-safe (a set already in the chain is not entered again)
 * and holds at most {@see self::MAX_DEPTH} ancestors. A parent id that names
 * no shipped set ends the chain: it is a typo, not a reason to fail a page.
 * Only the chain's token, override and dark layers are inherited. The design
 * system's stylesheets are the CHILD's: the chain is allowed to cross design
 * systems, and the child's design system wins.
 *
 * @spec openspec/specs/token-set-inheritance/spec.md
 */
class TokenSetChain {

	/**
	 * The most ancestors a set can inherit from.
	 *
	 * @var int
	 */
	public const int MAX_DEPTH = 4;

	/**
	 * Constructor.
	 *
	 * @param DesignSystemService $designSystemService Reads the token-sets.json entries.
	 */
	public function __construct(
		private readonly DesignSystemService $designSystemService,
	) {
	}//end __construct()

	/**
	 * The set and its ancestors, root first, the set itself last.
	 *
	 * @param string $tokenSet The token set id.
	 *
	 * @return array<int, string> The chain; always contains at least the set.
	 *
	 * @spec openspec/specs/token-set-inheritance/spec.md
	 */
	public function members(string $tokenSet): array {
		$chain = [$tokenSet];
		$current = $tokenSet;
		for ($depth = 0; $depth < self::MAX_DEPTH; $depth++) {
			$parent = $this->parentOf(tokenSet: $current);
			if ($parent === null || in_array($parent, $chain, true) === true) {
				break;
			}

			array_unshift($chain, $parent);
			$current = $parent;
		}

		return $chain;
	}//end members()

	/**
	 * The ancestors of a set, nearest first (what the admin picker shows).
	 *
	 * @param string $tokenSet The token set id.
	 *
	 * @return array<int, string> The ancestors, nearest parent first.
	 *
	 * @spec openspec/specs/token-set-inheritance/spec.md
	 */
	public function ancestors(string $tokenSet): array {
		return array_reverse(array_slice($this->members(tokenSet: $tokenSet), 0, -1));
	}//end ancestors()

	/**
	 * The declared parent of one set, when it names a known, other set.
	 *
	 * @param string $tokenSet The token set id.
	 *
	 * @return string|null The parent id, or null.
	 */
	private function parentOf(string $tokenSet): string|null {
		$parent = ($this->designSystemService->getTokenSetMeta(tokenSetId: $tokenSet)['extends'] ?? null);
		if (is_string($parent) === false || $parent === '' || $parent === $tokenSet) {
			return null;
		}

		if ($this->designSystemService->getTokenSetMeta(tokenSetId: $parent) === []) {
			return null;
		}

		return $parent;
	}//end parentOf()
}//end class
