<?php

/**
 * CSS var() chain resolver.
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
 * @spec openspec/specs/token-set-contrast-audit/spec.md#requirement-automated-contrast-audit-over-all-shipped-token-sets
 */

declare(strict_types=1);

namespace OCA\Thematiq\Service;

/**
 * Follows `var(--token)` indirections through one declaration map, as a
 * browser does. Split from CssParserService.
 *
 * @spec openspec/specs/token-set-contrast-audit/spec.md#requirement-automated-contrast-audit-over-all-shipped-token-sets
 */
final class CssVarResolver {

	/**
	 * How many `var()` hops are followed; it also stops a cyclic set.
	 */
	public const MAX_DEPTH = 4;

	/**
	 * Constructor.
	 *
	 * @param array<string, string> $declarations The declaration map to resolve against.
	 */
	public function __construct(
		private readonly array $declarations,
	) {
	}//end __construct()

	/**
	 * Resolve a declaration value through its `var(--token)` indirections.
	 *
	 * A reference with a fallback is followed too; the fallback is used only
	 * when the referenced token is absent. A value still a reference at the
	 * depth cap is reported unresolved rather than guessed.
	 *
	 * @param string $value The raw declaration value.
	 * @param int $depth The current recursion depth.
	 *
	 * @return array{value: string|null, unresolved: string|null} The resolved
	 *                                                            literal, or the name of the token the chain could not resolve.
	 *
	 * @spec openspec/specs/token-set-contrast-audit/spec.md#requirement-automated-contrast-audit-over-all-shipped-token-sets
	 */
	public function chain(string $value, int $depth = 0): array {
		$trimmed = trim($value);

		if (preg_match('/^var\(\s*(--[\w-]+)\s*(?:,(.*))?\)$/s', $trimmed, $matches) !== 1) {
			// Not a var() indirection - a literal (parseable or not).
			return ['value' => $trimmed, 'unresolved' => null];
		}

		if ($depth >= self::MAX_DEPTH) {
			return ['value' => null, 'unresolved' => $matches[1]];
		}

		return $this->follow(reference: ['token' => $matches[1], 'fallback' => trim(($matches[2] ?? ''))], depth: $depth);
	}//end chain()

	/**
	 * Follow one reference to its declaration, else to its fallback.
	 *
	 * @param array{token: string, fallback: string} $reference The referenced token and the var() fallback, empty when none.
	 * @param int $depth The depth of the reference.
	 *
	 * @return array{value: string|null, unresolved: string|null} The result.
	 *
	 * @spec openspec/specs/token-set-contrast-audit/spec.md#requirement-automated-contrast-audit-over-all-shipped-token-sets
	 */
	private function follow(array $reference, int $depth): array {
		if (array_key_exists($reference['token'], $this->declarations) === true) {
			return $this->chain(value: $this->declarations[$reference['token']], depth: ($depth + 1));
		}

		// The referenced token is absent, so the browser takes the fallback.
		if ($reference['fallback'] !== '') {
			return $this->chain(value: $reference['fallback'], depth: ($depth + 1));
		}

		return ['value' => null, 'unresolved' => $reference['token']];
	}//end follow()

	/**
	 * Replace every value of the map by the literal its chain reaches; a chain
	 * that does not resolve keeps its raw value.
	 *
	 * @return array<string, string> The same keys, with var() chains resolved.
	 *
	 * @spec openspec/specs/token-set-contrast-audit/spec.md#requirement-automated-contrast-audit-over-all-shipped-token-sets
	 */
	public function all(): array {
		$resolved = [];
		foreach ($this->declarations as $name => $value) {
			$resolved[$name] = ($this->chain(value: $value)['value'] ?? $value);
		}

		return $resolved;
	}//end all()
}//end class
