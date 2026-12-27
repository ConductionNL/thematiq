<?php

/**
 * NL Design Token Set catalogue entry builder.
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

use Closure;
use Psr\Log\LoggerInterface;

/**
 * Builds the catalogue entry of one discovered set file. Split from TokenSetService.
 *
 * @spec openspec/specs/token-sets/spec.md
 */
final class TokenSetEntryBuilder {

	/**
	 * Constructor.
	 *
	 * @param TokenSetShippedWarnings $warnings The shipped sets' audit warnings.
	 * @param array{logger: LoggerInterface, licenceGate: Closure} $hooks The logger, and a closure returning
	 *     the licence gate of the owning service.
	 */
	public function __construct(
		private readonly TokenSetShippedWarnings $warnings,
		private readonly array $hooks,
	) {
	}//end __construct()

	/**
	 * The catalogue entry of one discovered set file.
	 *
	 * @param string $id The token set id (the file name without `.css`).
	 * @param array<string, mixed> $sources The app path, and the shipped and uploaded metadata and captured branding by id.
	 *
	 * @return array<string, mixed> The entry.
	 *
	 * @spec openspec/specs/token-sets/spec.md
	 */
	public function entry(string $id, array $sources): array {
		// Shipped manifest takes precedence on an (impossible) id collision.
		$shippedMeta = ($sources['shipped'][$id] ?? null);
		$meta = $this->resolveMeta(id: $id, metas: ['shipped' => $shippedMeta, 'custom' => ($sources['custom'][$id] ?? null)]);

		$tokenSet = $this->baseEntry(id: $id, meta: $meta);
		$tokenSet = $this->withTheming(tokenSet: $tokenSet, candidates: [($sources['captured'][$id] ?? null), ($meta['theming'] ?? null)]);
		$tokenSet = $this->withLayout(tokenSet: $tokenSet, layout: ($meta['layout'] ?? null));

		$listed = new ListedTokenSet(
			id: $id,
			appPath: $sources['appPath'],
			meta: ($meta ?? []),
			entry: $this->applyProvenance(tokenSet: $tokenSet, meta: ($meta ?? []))
		);

		return $this->applyWarnings(set: $listed, isCustom: (str_starts_with($id, 'custom-') === true && $shippedMeta === null));
	}//end entry()

	/**
	 * Apply optional upstream provenance and licence fields onto an entry.
	 *
	 * @param array<string, mixed> $tokenSet The token set entry being built.
	 * @param array<string, mixed> $meta The merged manifest metadata for this id.
	 *
	 * @return array<string, mixed> The token set entry with provenance applied.
	 *
	 * @spec openspec/specs/upstream-freshness/spec.md
	 */
	private function applyProvenance(array $tokenSet, array $meta): array {
		if (isset($meta['upstreamVersion']) === true) {
			$tokenSet['upstreamVersion'] = $meta['upstreamVersion'];
		}

		if (isset($meta['upstreamRef']) === true) {
			$tokenSet['upstreamRef'] = $meta['upstreamRef'];
		}

		$gate = $this->hooks['licenceGate']();
		$licence = $gate->licenceOf(tokenSetId: (string)$tokenSet['id']);
		if ($licence !== null) {
			$licence['confirmed'] = ($gate->confirmation(tokenSetId: (string)$tokenSet['id']) !== null);
			$tokenSet['licence'] = $licence;
		}

		return $tokenSet;
	}//end applyProvenance()

	/**
	 * The id, name, description and design system of a catalogue entry, with
	 * defaults where the metadata has none, and the set it extends when it names one.
	 *
	 * @param string $id The token set id.
	 * @param array<string, mixed>|null $meta The resolved metadata.
	 *
	 * @return array<string, mixed> The entry.
	 *
	 * @spec openspec/specs/token-sets/spec.md
	 */
	private function baseEntry(string $id, array|null $meta): array {
		$name = ucwords(str_replace('-', ' ', $id));

		$entry = [
			'id' => $id,
			'name' => $meta['name'] ?? $name,
			'description' => $meta['description'] ?? 'Design tokens for ' . $name,
			'design_system' => $meta['design_system'] ?? 'nldesign',
		];

		// The set it builds on, so the admin panel can say so ("Builds on").
		$parent = ($meta['extends'] ?? null);
		if (is_string($parent) === true && $parent !== '') {
			$entry['extends'] = $parent;
		}

		return $entry;
	}//end baseEntry()

	/**
	 * The entry with the theming block of the set: the captured branding when
	 * it has one, else the manifest's own block.
	 *
	 * @param array<string, mixed> $tokenSet The entry so far.
	 * @param array<int, mixed> $candidates The captured branding, then the manifest's block.
	 *
	 * @return array<string, mixed> The entry.
	 *
	 * @spec openspec/specs/token-sets/spec.md
	 */
	private function withTheming(array $tokenSet, array $candidates): array {
		$theming = $this->entryTheming(candidates: $candidates);
		if ($theming !== null) {
			$tokenSet['theming'] = $theming;
		}

		return $tokenSet;
	}//end withTheming()

	/**
	 * The entry with the workplace layout, and every layout default, the set brings.
	 *
	 * @param array<string, mixed> $tokenSet The entry so far.
	 * @param mixed $layout The manifest's layout block, if any.
	 *
	 * @return array<string, mixed> The entry.
	 *
	 * @spec openspec/specs/token-sets/spec.md
	 */
	private function withLayout(array $tokenSet, mixed $layout): array {
		if (is_array($layout) === false) {
			return $tokenSet;
		}

		if (is_string($layout['workplace_layout'] ?? null) === true) {
			$tokenSet['workplaceLayout'] = $layout['workplace_layout'];
		}

		$tokenSet['layout'] = $layout;

		return $tokenSet;
	}//end withLayout()

	/**
	 * The theming block of a catalogue entry: the captured branding when the
	 * set has one, else the manifest's own block.
	 *
	 * @param array<int, mixed> $candidates The captured branding, then the manifest's block.
	 *
	 * @return array<string, mixed>|null The first candidate that is a block, or null.
	 *
	 * @spec openspec/specs/token-sets/spec.md
	 */
	private function entryTheming(array $candidates): array|null {
		foreach ($candidates as $theming) {
			if (is_array($theming) === true) {
				return $theming;
			}
		}

		return null;
	}//end entryTheming()

	/**
	 * Resolve the merged metadata for one discovered id, logging the custom
	 * side on an (impossible) id collision so the shipped manifest wins.
	 *
	 * @param string $id The token set id.
	 * @param array{shipped: array<string, mixed>|null, custom: array<string, mixed>|null} $metas The shipped and the
	 *     custom manifest entry, each null when there is none.
	 *
	 * @return array<string, mixed>|null The resolved metadata, or null when neither manifest has an entry.
	 *
	 * @spec openspec/specs/token-sets/spec.md
	 */
	private function resolveMeta(string $id, array $metas): array|null {
		if ($metas['shipped'] !== null && $metas['custom'] !== null) {
			$this->hooks['logger']->warning(
				'NL Design token set id "' . $id . '" exists in both the shipped and custom manifests; using the shipped metadata.'
			);

			return $metas['shipped'];
		}

		return ($metas['shipped'] ?? $metas['custom']);
	}//end resolveMeta()

	/**
	 * Resolve the WCAG contrast warnings for a token set entry: the
	 * uploader-supplied ones for a genuine custom set, else a live audit.
	 *
	 * @param ListedTokenSet $set The set: its id, app path, merged manifest metadata and entry so far.
	 * @param bool $isCustom Whether this is a genuine (unshadowed) custom upload.
	 *
	 * @return array<string, mixed> The token set entry with warnings applied, if any.
	 *
	 * @spec openspec/specs/token-sets/spec.md#requirement-incomplete-sets-are-surfaced-in-the-admin-dropdown
	 */
	private function applyWarnings(ListedTokenSet $set, bool $isCustom): array {
		$tokenSet = $set->entry;
		if ($isCustom === true) {
			$tokenSet['custom'] = true;
			if (isset($set->meta['warnings']) === true && is_array($set->meta['warnings']) === true) {
				$tokenSet['warnings'] = $set->meta['warnings'];
			}

			return $tokenSet;
		}

		$warnings = $this->warnings->warnings(set: $set);
		if (empty($warnings) === false) {
			$tokenSet['warnings'] = $warnings;
		}

		return $tokenSet;
	}//end applyWarnings()
}//end class
