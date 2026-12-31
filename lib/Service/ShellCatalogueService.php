<?php

/**
 * Every shipped token set as shell roles, with what the repository says about its logo and fonts.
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
 * @spec openspec/specs/shell-catalogue/spec.md#requirement-every-shipped-set-is-in-the-catalogue
 */

declare(strict_types=1);

namespace OCA\Thematiq\Service;

use OCA\Thematiq\Service\RuntimeFile\RuntimeFileStore;
use OCA\Thematiq\Service\RuntimeFile\SetFileReader;

/**
 * Builds the shell catalogue: one entry per `css/tokens/<id>.css`, each with
 * the eighteen roles {@see ShellRoleMapper} gives the shell tokens endpoint,
 * and a statement about the set's logo and fonts that another product can act
 * on without reading this repository.
 *
 * It reads files only: no instance, no administrator's values, no uploads. The
 * same tree always gives the same catalogue.
 *
 * `redistributable` is the careful part. It is `true` only where this
 * repository itself says the file is ours or carries a licence that allows
 * passing it on, `false` only where the repository says it may not be, and
 * `null` everywhere else. The default licence in `REUSE.toml` is not such a
 * statement for an organisation's logo: it labels every file nobody claimed,
 * and nobody wrote down whose artwork a municipality's logo is.
 *
 * @spec openspec/specs/shell-catalogue/spec.md#requirement-every-shipped-set-is-in-the-catalogue
 */
class ShellCatalogueService {

	/**
	 * The version of the catalogue's shape.
	 *
	 * @var int
	 */
	public const VERSION = 1;

	/**
	 * Constructor.
	 *
	 * @param ShippedTokenSetAuditService $declarations Resolves a set's declarations.
	 * @param ShellRoleMapper $mapper Maps them onto the eighteen roles.
	 * @param ShellCatalogueFonts $fonts Builds the font list.
	 * @param ReuseLicences $licences Reads `REUSE.toml`.
	 * @param ShellCatalogueVocabulary $vocabulary Picks a set's own vocabulary.
	 * @param SetFileReader $files Reads a set's files from the release or the store.
	 */
	public function __construct(
		private readonly ShippedTokenSetAuditService $declarations,
		private readonly ShellRoleMapper $mapper,
		private readonly ShellCatalogueFonts $fonts = new ShellCatalogueFonts(),
		private readonly ReuseLicences $licences = new ReuseLicences(),
		private readonly ShellCatalogueVocabulary $vocabulary = new ShellCatalogueVocabulary(),
		private readonly SetFileReader $files = new SetFileReader(),
	) {
	}//end __construct()

	/**
	 * The catalogue of every shipped set.
	 *
	 * `generated_from` is a digest of the sets and fonts below it, unless the
	 * caller names a source: the catalogue is committed, and a version or a
	 * commit written into it would make it stale on the next release.
	 *
	 * @param string $appPath The app root path.
	 * @param string|null $generatedFrom What the catalogue was made from, or null for the digest.
	 *
	 * The catalogue: `version`, `generated_from`, `sets` and `fonts`.
	 *
	 * @return array{version: int, generated_from: string, sets: array<int, array<string, mixed>>, fonts: array<int, array<string, mixed>>}
	 *
	 * @spec openspec/specs/shell-catalogue/spec.md#requirement-every-shipped-set-is-in-the-catalogue
	 */
	public function build(string $appPath, ?string $generatedFrom = null): array {
		$evidence = new CatalogueEvidence(
			appPath: $appPath,
			manifest: $this->manifest(appPath: $appPath),
			annotations: $this->licences->annotations(appPath: $appPath)
		);

		$sets = $this->setsOf(evidence: $evidence);
		$fonts = $this->fonts->fontsOf(evidence: $evidence, families: $this->familiesOf(sets: $sets));

		return [
			'version' => self::VERSION,
			'generated_from' => ($generatedFrom ?? $this->digestOf(sets: $sets, fonts: $fonts)),
			'sets' => $sets,
			'fonts' => $fonts,
		];
	}//end build()

	/**
	 * What a catalogue is generated from when no source is named: a digest of its sets and fonts.
	 *
	 * @param array<int, array<string, mixed>> $sets The sets.
	 * @param array<int, array<string, mixed>> $fonts The fonts.
	 *
	 * @return string The digest.
	 */
	private function digestOf(array $sets, array $fonts): string {
		return 'sets:' . substr(hash('sha256', (string)json_encode([$sets, $fonts])), 0, 16);
	}//end digestOf()

	/**
	 * The ids of the shipped sets: one per `css/tokens/<id>.css`, sorted.
	 *
	 * @param string $appPath The app root path.
	 *
	 * @return string[] The ids.
	 */
	private function shippedIds(string $appPath): array {
		$ids = [];
		$files = glob($appPath . '/css/tokens/*.css');
		if ($files === false) {
			$files = [];
		}

		foreach ($files as $file) {
			$ids[] = basename($file, '.css');
		}

		sort($ids, SORT_STRING);

		return $ids;
	}//end shippedIds()

	/**
	 * The catalogue's sets, in id order, each with its logo block.
	 *
	 * @param CatalogueEvidence $evidence The app root, the manifest and the `REUSE.toml` annotations.
	 *
	 * @return array<int, array<string, mixed>> The sets.
	 */
	private function setsOf(CatalogueEvidence $evidence): array {
		$sets = [];
		foreach ($this->shippedIds(appPath: $evidence->appPath) as $id) {
			$name = $this->nameOf(id: $id, meta: $evidence->metaOf(id: $id));
			$set = $this->entry(appPath: $evidence->appPath, id: $id, name: $name, store: null);
			$logo = ['logo' => $this->logoOf(evidence: $evidence, id: $id)];
			$sets[] = (array_slice($set, 0, 3, true) + $logo + array_slice($set, 3, null, true));
		}

		return $sets;
	}//end setsOf()

	/**
	 * The font families the sets name, each with the ids of the sets that name it.
	 *
	 * @param array<int, array<string, mixed>> $sets The catalogue's sets.
	 *
	 * @return array<string, string[]> Family => set ids, in set order.
	 */
	private function familiesOf(array $sets): array {
		$families = [];
		foreach ($sets as $set) {
			foreach ($this->fonts->familiesIn(stack: $set['tokens']['font-family']) as $family) {
				$families[$family][] = $set['id'];
			}
		}

		return $families;
	}//end familiesOf()

	/**
	 * One set in the shape the catalogue and the OpenProject plugin's set file share:
	 * `id`, `name`, the eighteen `tokens`, and the optional `vocabulary` and `dark`. The
	 * caller adds the `logo`.
	 *
	 * @param string $appPath The app root path.
	 * @param string $id The set id.
	 * @param string $name The set's name.
	 * @param RuntimeFileStore|null $store Where uploaded sets live; null for the release only.
	 *
	 * @return array<string, mixed> The entry.
	 *
	 * @spec openspec/specs/openproject-set-file/spec.md#requirement-any-token-set-can-be-downloaded-as-the-plugins-set-file
	 */
	public function entry(string $appPath, string $id, string $name, ?RuntimeFileStore $store): array {
		$light = $this->declarations->resolveDeclarations(appPath: $appPath, id: $id, theming: []);
		$set = [
			'id' => $id,
			'name' => $name,
			'tokens' => $this->mapper->map(tokens: $light),
		];

		return $set + $this->optionalBlocks(appPath: $appPath, id: $id, store: $store, light: $light);
	}//end entry()

	/**
	 * The optional blocks of a catalogue entry: the set's own vocabulary and its dark variant.
	 *
	 * @param string $appPath The app's directory.
	 * @param string $id The token set id.
	 * @param RuntimeFileStore|null $store The runtime file store, when the set may live there.
	 * @param array<string, string> $light The light declarations of the set.
	 *
	 * @return array<string, mixed> `vocabulary` and `dark`, each only when the set has it.
	 */
	private function optionalBlocks(string $appPath, string $id, ?RuntimeFileStore $store, array $light): array {
		$blocks = [];

		// The set's own tokens beyond the roles, so another product can carry them.
		$css = (string)$this->files->read(appPath: $appPath, name: 'css/tokens/' . $id . '.css', store: $store);
		$vocabulary = $this->vocabulary->ofSet(css: $css, resolved: $light);
		if ($vocabulary !== []) {
			$blocks['vocabulary'] = $vocabulary;
		}

		// Only a set that ships a dark variant has dark roles.
		$dark = $this->files->darkDeclarations(css: (string)$this->files->read($appPath, 'css/tokens/dark/' . $id . '.css', $store));
		if ($dark !== []) {
			$blocks['dark'] = $this->darkEntry(light: $light, dark: $dark);
		}

		return $blocks;
	}//end optionalBlocks()

	/**
	 * The dark variant of a catalogue entry: its role tokens and, where it has any, its own vocabulary.
	 *
	 * @param array<string, string> $light The light declarations of the set.
	 * @param array<string, string> $dark The dark declarations, not empty.
	 *
	 * @return array<string, mixed> The `dark` block.
	 */
	private function darkEntry(array $light, array $dark): array {
		// A set that names no page background draws on Nextcloud's own,
		// which is white in light and dark in dark. The light
		// declarations carry the white; a dark page must not inherit it.
		if (isset($dark['--nldesign-color-background']) === false) {
			$dark['--nldesign-color-background'] = DarkPaletteService::NEXTCLOUD_DARK_MAIN_BACKGROUND;
		}

		$block = ['tokens' => $this->mapper->mapDark(tokens: array_merge($light, $dark))];

		// The dark variant's own values for the vocabulary, as its file states them.
		$darkVocabulary = $this->vocabulary->ofDeclarations(declarations: $dark);
		if ($darkVocabulary !== []) {
			$block['vocabulary'] = $darkVocabulary;
		}

		return $block;
	}//end darkEntry()

	/**
	 * The catalogue as the file that is committed: pretty printed, one trailing newline.
	 *
	 * @param array<string, mixed> $catalogue The catalogue.
	 *
	 * @return string The JSON.
	 *
	 * @spec openspec/specs/shell-catalogue/spec.md#requirement-the-catalogue-is-reproducible
	 */
	public function render(array $catalogue): string {
		return json_encode($catalogue, (JSON_PRETTY_PRINT | JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE)) . "\n";
	}//end render()

	/**
	 * The repository-relative files another product may copy: the logos marked redistributable.
	 *
	 * @param array<string, mixed> $catalogue The catalogue.
	 *
	 * @return string[] The paths, sorted.
	 *
	 * @spec openspec/specs/shell-catalogue/spec.md#requirement-a-logo-is-redistributable-only-when-the-repository-says-so
	 */
	public function redistributableLogos(array $catalogue): array {
		$files = [];
		foreach ($catalogue['sets'] as $set) {
			if ($set['logo']['redistributable'] !== true) {
				continue;
			}

			foreach ([$set['logo']['file'], $set['logo']['inverse_file']] as $file) {
				if ($file !== null) {
					$files[] = $file;
				}
			}
		}

		sort($files, SORT_STRING);

		return $files;
	}//end redistributableLogos()

	/**
	 * The entries of `token-sets.json`, by id.
	 *
	 * @param string $appPath The app root path.
	 *
	 * @return array<string, array<string, mixed>> The entries.
	 */
	private function manifest(string $appPath): array {
		$decoded = json_decode($this->licences->read(path: $appPath . '/token-sets.json'), true);
		if (is_array($decoded) === false) {
			return [];
		}

		$entries = [];
		foreach ($decoded as $entry) {
			if (is_array($entry) === true && is_string(($entry['id'] ?? null)) === true) {
				$entries[$entry['id']] = $entry;
			}
		}

		return $entries;
	}//end manifest()

	/**
	 * A set's display name: the manifest's, else the id spelled out, as the endpoint does.
	 *
	 * @param string $id The set id.
	 * @param array<string, mixed> $meta The set's manifest entry.
	 *
	 * @return string The name.
	 */
	private function nameOf(string $id, array $meta): string {
		$name = ($meta['name'] ?? null);
		if (is_string($name) === true && $name !== '') {
			return $name;
		}

		return ucwords(str_replace('-', ' ', $id));
	}//end nameOf()

	/**
	 * The logo block of one set.
	 *
	 * @param CatalogueEvidence $evidence The app root, the set's manifest entry and the `REUSE.toml` annotations.
	 * @param string $id The set id.
	 *
	 * @return array{file: string|null, inverse_file: string|null, licence: string|null, redistributable: bool|null, basis: string|null} The block.
	 *
	 * @spec openspec/specs/shell-catalogue/spec.md#requirement-every-shipped-set-is-in-the-catalogue
	 */
	public function logoOf(CatalogueEvidence $evidence, string $id): array {
		return (new ShellCatalogueLogos(licences: $this->licences))->logoOf(evidence: $evidence, id: $id);
	}//end logoOf()

}//end class
