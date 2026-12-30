<?php

/**
 * NL Design Token Set Service.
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

use OCA\Thematiq\Kernel\Contracts\AppIdentity;
use OCP\IConfig;

/**
 * Service for filesystem-based token set discovery.
 *
 * Discovers available token sets by scanning css/tokens/ directory and merging
 * metadata from token-sets.json (shipped sets) and the custom_token_sets
 * appconfig manifest (admin-uploaded custom-* sets).
 *
 * @phpstan-type TokenSetEntry array{
 *     id: string,
 *     name: string,
 *     description: string,
 *     design_system: string,
 *     extends?: string,
 *     theming?: array<string, mixed>,
 *     workplaceLayout?: string,
 *     custom?: bool,
 *     warnings?: array<int, array<string, mixed>>,
 *     upstreamVersion?: string,
 *     upstreamRef?: string,
 *     licence?: array<string, mixed>
 * }
 * @psalm-type   TokenSetEntry array{
 *     id: string,
 *     name: string,
 *     description: string,
 *     design_system: string,
 *     extends?: string,
 *     theming?: array<string, mixed>,
 *     workplaceLayout?: string,
 *     custom?: bool,
 *     warnings?: array<int, array<string, mixed>>,
 *     upstreamVersion?: string,
 *     upstreamRef?: string,
 *     licence?: array<string, mixed>
 * }
 *
 * @spec openspec/specs/token-sets/spec.md
 * @spec openspec/specs/custom-token-sets/spec.md
 */
class TokenSetService {

	use ProvidesLicenceGate;

	/**
	 * Distributed cache for the resolved WCAG level, keyed by set id.
	 * Deliberately the same `ICache` prefix (`thematiq_wcag_level`)
	 * `Capabilities` uses, so the public catalogue and the active-theme
	 * capability share one cache entry per set id. The two MUST be edited
	 * together — nothing enforces the pairing, and when the app-id rename moved
	 * only `Capabilities`, the sharing this comment promises silently stopped
	 * happening and the level was computed twice.
	 *
	 * @var TokenSetCatalogueLevel
	 */
	private TokenSetCatalogueLevel $wcagLevels;

	/**
	 * Builds the catalogue entry of one discovered set file.
	 *
	 * @var TokenSetEntryBuilder
	 */
	private TokenSetEntryBuilder $entries;

	/**
	 * Constructor.
	 *
	 * @param TokenSetFiles $setFiles The app manager, the runtime file store and the set file reader.
	 * @param TokenSetRuntime $runtime The config, the cache factory and the logger.
	 * @param TokenSetAudits $audits The contrast, vocabulary and typeface audits.
	 */
	public function __construct(
		private readonly TokenSetFiles $setFiles,
		private readonly TokenSetRuntime $runtime,
		private readonly TokenSetAudits $audits,
	) {
		$this->wcagLevels = new TokenSetCatalogueLevel(
			audits: $audits,
			setFiles: $setFiles,
			wcagCache: $runtime->cacheFactory->createDistributed(prefix: 'thematiq_wcag_level')
		);
		$this->entries = $this->entryBuilder();
	}//end __construct()

	/**
	 * The builder of one catalogue entry.
	 *
	 * @return TokenSetEntryBuilder The builder.
	 *
	 * @spec openspec/specs/token-sets/spec.md
	 */
	private function entryBuilder(): TokenSetEntryBuilder {
		return new TokenSetEntryBuilder(
			warnings: $this->shippedWarnings(),
			hooks: ['logger' => $this->runtime->logger, 'licenceGate' => fn (): RestrictedSetGate => $this->licenceGate()]
		);
	}//end entryBuilder()

	/**
	 * The audit warnings of the shipped sets, cached locally.
	 *
	 * @return TokenSetShippedWarnings The warnings.
	 *
	 * @spec openspec/specs/token-sets/spec.md
	 */
	private function shippedWarnings(): TokenSetShippedWarnings {
		return new TokenSetShippedWarnings(
			cache: new TokenSetWarningsCache(
				setFiles: $this->setFiles,
				cache: $this->runtime->cacheFactory->createLocal(prefix: 'thematiq_set_warnings')
			),
			audits: $this->audits
		);
	}//end shippedWarnings()

	/**
	 * Get the absolute path to the app's directory.
	 *
	 * Public because `TokenSetSelectionPolicy` reads `token-sets.json` from the
	 * same root this service discovers from, and resolving the path twice is how
	 * two layers end up disagreeing about which app directory they are in.
	 *
	 * @return string The app directory path.
	 *
	 * @spec openspec/specs/token-sets/spec.md#requirement-filesystem-based-discovery
	 */
	public function getAppPath(): string {
		return $this->setFiles->appManager->getAppPath('thematiq');
	}//end getAppPath()

	/**
	 * The config service the licence gate keeps its confirmations in.
	 *
	 * @return IConfig The config.
	 *
	 * @spec openspec/specs/token-set-licences/spec.md#requirement-every-path-that-applies-a-set-asks-the-same-gate
	 */
	protected function licenceConfig(): IConfig {
		return $this->runtime->config;
	}//end licenceConfig()

	/**
	 * How many token sets {@see self::getAvailableTokenSets()} lists, without building the catalogue.
	 *
	 * One entry per stylesheet in the release's `css/tokens/` and in the
	 * runtime store, exactly the files the catalogue scans; the manifests,
	 * the captured branding and the audits are not read.
	 *
	 * @return int The number of available token sets.
	 *
	 * @spec openspec/specs/token-sets/spec.md
	 */
	public function countAvailableTokenSets(): int {
		$files = $this->setFiles->files->fileNames(appPath: $this->getAppPath(), directory: 'css/tokens', store: $this->setFiles->store);

		return count(array_filter($files, static fn (string $file): bool => str_ends_with($file, '.css') === true));
	}//end countAvailableTokenSets()

	/**
	 * Get all available token sets with metadata.
	 *
	 * Scans css/tokens/ for CSS files and merges metadata from token-sets.json.
	 * Entries carry an optional upstreamVersion/upstreamRef pass-through when
	 * present in the manifest — inert for every consumer except the
	 * upstream-freshness comparison.
	 *
	 * @return array<int, TokenSetEntry> The available token sets.
	 *
	 * @spec openspec/specs/token-sets/spec.md
	 * @spec openspec/specs/upstream-freshness/spec.md
	 */
	public function getAvailableTokenSets(): array {
		$appPath = $this->getAppPath();
		$sources = $this->entrySources(appPath: $appPath);

		// Scan the release for shipped sets and the store for uploaded ones.
		$tokenSets = [];
		foreach ($this->setFiles->files->fileNames(appPath: $appPath, directory: 'css/tokens', store: $this->setFiles->store) as $file) {
			if (str_ends_with($file, '.css') === true) {
				$tokenSets[] = $this->entries->entry(id: basename($file, '.css'), sources: $sources);
			}
		}

		// Keep what this read audited for the next read after a cache flush.
		$this->audits->stored()?->write(appPath: $appPath);

		// Sort alphabetically by name.
		usort($tokenSets, fn ($a, $b) => strcasecmp($a['name'], $b['name']));

		return $tokenSets;
	}//end getAvailableTokenSets()

	/**
	 * What an entry is built from.
	 *
	 * Shipped metadata (token-sets.json), uploaded metadata (appconfig), and
	 * the Nextcloud branding each set captured when it was saved (see
	 * BrandingCaptureService): what the admin had on when they saved this
	 * theme, which is what applying the theme is meant to bring back.
	 *
	 * @param string $appPath The app's path.
	 *
	 * @return array<string, mixed> The sources.
	 */
	private function entrySources(string $appPath): array {
		return [
			'appPath' => $appPath,
			'shipped' => $this->readManifest(manifestPath: $appPath . '/token-sets.json'),
			'custom' => $this->readCustomManifest(),
			'captured' => $this->readCapturedTheming(),
		];
	}//end entrySources()

	/**
	 * The Nextcloud branding each set captured when it was saved, by set id.
	 *
	 * @return array<string, mixed> The captured theming blocks; empty when none are stored or the value is unreadable.
	 *
	 * @spec openspec/specs/token-sets/spec.md
	 */
	private function readCapturedTheming(): array {
		$captured = json_decode(
			(string)$this->runtime->config->getAppValue(AppIdentity::APP_ID, BrandingCaptureService::CAPTURED_KEY, '{}'),
			true
		);
		if (is_array($captured) === false) {
			return [];
		}

		return $captured;
	}//end readCapturedTheming()

	/**
	 * Project the catalogue to the closed, non-admin, 5-field public shape:
	 * `{ id, name, design_system, theming: {primary_color, background_color,
	 * logo?}, wcagLevel }`.
	 *
	 * Reuses `getAvailableTokenSets()` verbatim for discovery — no second
	 * scan, no second manifest-merge logic — and deliberately omits
	 * `description`, `custom`, `warnings`, `upstreamVersion`, and
	 * `upstreamRef`, which are internal/admin-only fields. `wcagLevel` is
	 * computed via the same `ShippedTokenSetAuditService::auditSet()` path
	 * `Capabilities::computeWcagLevel()` already uses for the active set,
	 * cached under the same `ICache` prefix (`thematiq_wcag_level`).
	 *
	 * The public catalogue entries.
	 *
	 * @return array<int, array{id: string, name: string, design_system: string, theming: array<string, string>, wcagLevel: string|null}>
	 *
	 * @spec openspec/specs/app-token-set-selection/spec.md
	 */
	public function getPublicCatalogue(): array {
		$appPath = $this->getAppPath();

		$catalogue = [];
		foreach ($this->getAvailableTokenSets() as $entry) {
			$catalogue[] = [
				'id' => $entry['id'],
				'name' => $entry['name'],
				'design_system' => $entry['design_system'],
				'theming' => $this->publicTheming(entry: $entry),
				'wcagLevel' => $this->wcagLevels->level(appPath: $appPath, entry: $entry),
			];
		}//end foreach

		// Keep the levels this read measured for the next read after a cache flush.
		$this->audits->stored()?->write(appPath: $appPath);

		return $catalogue;
	}//end getPublicCatalogue()

	/**
	 * The theming values a set publishes: its colours, and its logo when it has one.
	 *
	 * @param array<string, mixed> $entry The token set entry.
	 *
	 * @return array<string, mixed> The public theming values.
	 */
	private function publicTheming(array $entry): array {
		$theming = [
			'primary_color' => ($entry['theming']['primary_color'] ?? null),
			'background_color' => ($entry['theming']['background_color'] ?? null),
		];
		$logo = ($entry['theming']['logo'] ?? null);
		if (is_string($logo) === true && $logo !== '') {
			$theming['logo'] = $logo;
		}

		return $theming;
	}//end publicTheming()

	/**
	 * Check if a token set exists on the filesystem.
	 *
	 * @param string $tokenSetId The token set identifier.
	 *
	 * @return bool True if the CSS file exists.
	 *
	 * @spec openspec/specs/token-sets/spec.md
	 */
	public function isValidTokenSet(string $tokenSetId): bool {
		// Prevent path traversal.
		if (str_contains($tokenSetId, '/') === true || str_contains($tokenSetId, '..') === true) {
			return false;
		}

		return $this->setFiles->files->exists(appPath: $this->getAppPath(), name: 'css/tokens/' . $tokenSetId . '.css', store: $this->setFiles->store);
	}//end isValidTokenSet()

	/**
	 * Read the token-sets.json manifest and index by id.
	 *
	 * @param string $manifestPath Path to token-sets.json.
	 *
	 * @return array<string, array<string, mixed>> Metadata indexed by id.
	 *
	 * @spec openspec/specs/token-sets/spec.md
	 */
	private function readManifest(string $manifestPath): array {
		return (new IndexedJsonManifest())->read(path: $manifestPath);
	}//end readManifest()

	/**
	 * Read the custom-set appconfig manifest, indexed by id.
	 *
	 * The manifest is a JSON object keyed by the custom set id, so it is
	 * already in the indexed shape readManifest() produces for the shipped
	 * list. Malformed JSON degrades to an empty map.
	 *
	 * @return array<string, array<string, mixed>> Custom metadata indexed by id.
	 *
	 * @spec openspec/specs/custom-token-sets/spec.md
	 */
	private function readCustomManifest(): array {
		$raw = $this->runtime->config->getAppValue(AppIdentity::APP_ID, 'custom_token_sets', '{}');
		$decoded = json_decode($raw, true);

		if (is_array($decoded) === false) {
			return [];
		}

		return $decoded;
	}//end readCustomManifest()

}//end class
