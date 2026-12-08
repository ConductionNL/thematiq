<?php

/**
 * The token registry as the editor shows it, with each description in the administrator's language.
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
 * @spec openspec/specs/token-editor-ui/spec.md#requirement-each-row-shows-nextclouds-own-value-and-the-tokens-note
 */

declare(strict_types=1);

namespace OCA\Thematiq\Service;

use OCP\IL10N;

/**
 * A row's `note` is the English `description` of its variable-status entry; this translates it.
 *
 * @spec openspec/specs/token-editor-ui/spec.md#requirement-each-row-shows-nextclouds-own-value-and-the-tokens-note
 */
final class TokenDescriptions {

	/**
	 * Constructor.
	 *
	 * @param IL10N|null $l10n The translator; without it the descriptions stay English.
	 */
	public function __construct(
		private readonly ?IL10N $l10n = null,
	) {
	}//end __construct()

	/**
	 * The token registry with each description translated.
	 *
	 * @return array<string, array<string, mixed>> Token name => registry entry.
	 *
	 * @SuppressWarnings(PHPMD.StaticAccess) - TokenRegistry uses static methods by design
	 *
	 * @spec openspec/specs/token-editor-ui/spec.md#requirement-each-row-shows-nextclouds-own-value-and-the-tokens-note
	 */
	public function registry(): array {
		return array_map(
			fn (array $meta): array => $this->translated(meta: $meta),
			TokenRegistry::getTokens()
		);
	}//end registry()

	/**
	 * One registry entry with its description translated, when it has one and there is a translator.
	 *
	 * @param array<string, mixed> $meta The entry.
	 *
	 * @return array<string, mixed> The entry.
	 */
	private function translated(array $meta): array {
		$note = ($meta['note'] ?? null);
		if ($this->l10n !== null && is_string($note) === true && $note !== '') {
			$meta['note'] = $this->l10n->t($note);
		}

		return $meta;
	}//end translated()
}//end class
