<?php

/**
 * NL Design — Design System Service.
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
 * @spec openspec/specs/css-architecture/spec.md
 * @spec openspec/specs/css-architecture/spec.md
 * @spec openspec/specs/css-architecture/spec.md
 * @spec openspec/specs/css-architecture/spec.md
 * @spec openspec/specs/icon-packs/spec.md
 */

declare(strict_types=1);

namespace OCA\Thematiq\Service;

use OCA\Thematiq\Service\RuntimeFile\RuntimeFileStore;
use OCP\App\IAppManager;
use OCP\IConfig;

/**
 * Service for resolving design system stylesheet bundles and icon packs.
 *
 * Reads design-systems.json and token-sets.json to determine which CSS
 * stylesheets should be loaded for a given token set, and which icon pack(s)
 * (openspec/specs/icon-packs/spec.md) the active design system serves.
 *
 * @spec openspec/specs/css-architecture/spec.md
 * @spec openspec/specs/css-architecture/spec.md
 * @spec openspec/specs/css-architecture/spec.md
 * @spec openspec/specs/css-architecture/spec.md
 * @spec openspec/specs/icon-packs/spec.md
 */
class DesignSystemService {

	/**
	 * The app manager for resolving paths.
	 *
	 * @var IAppManager
	 */
	private IAppManager $appManager;

	/**
	 * Reads the appconfig icon-pack override.
	 *
	 * @var IConfig
	 */
	private IConfig $config;

	/**
	 * Cached design systems (indexed by id).
	 *
	 * @var array<string, array>|null
	 */
	private ?array $designSystems = null;

	/**
	 * Cached token set metadata (indexed by id).
	 *
	 * @var array<string, array>|null
	 */
	private ?array $tokenSetMeta = null;

	/**
	 * Icon pack name and override handling.
	 *
	 * @var IconPackSupport
	 */
	private IconPackSupport $icons;

	/**
	 * The admin-created sets' manifest reader.
	 *
	 * @var CustomSetMetaReader
	 */
	private CustomSetMetaReader $customMeta;

	/**
	 * Constructor.
	 *
	 * @param IAppManager $appManager The app manager for resolving paths.
	 * @param IConfig $config Reads the appconfig icon-pack override.
	 * @param RuntimeFileStore|null $store Where an uploaded set's dark variant is kept.
	 */
	public function __construct(
		IAppManager $appManager,
		IConfig $config,
		private readonly ?RuntimeFileStore $store = null,
	) {
		$this->appManager = $appManager;
		$this->config = $config;
		$this->icons = new IconPackSupport(config: $config);
		$this->customMeta = new CustomSetMetaReader(config: $config);
	}//end __construct()

	/**
	 * Get the absolute path to the app's directory.
	 *
	 * @return string The app directory path.
	 */
	private function getAppPath(): string {
		return $this->appManager->getAppPath('thematiq');
	}//end getAppPath()

	/**
	 * Get all available design systems.
	 *
	 * @return array<string, array{
	 *     id: string,
	 *     name: string,
	 *     description: string,
	 *     stylesheets: string[],
	 *     versioned_stylesheets?: array<string, string[]>,
	 *     icon_pack?: string|string[],
	 *     documentation_url?: string
	 * }> Indexed by id.
	 *
	 * @spec openspec/specs/css-architecture/spec.md
	 */
	public function getDesignSystems(): array {
		if ($this->designSystems !== null) {
			return $this->designSystems;
		}

		$path = $this->getAppPath() . '/design-systems.json';
		$this->designSystems = $this->readJsonManifest(path: $path);

		return $this->designSystems;
	}//end getDesignSystems()

	/**
	 * Get a single design system by id.
	 *
	 * Returns a fallback with empty stylesheets if the id is not found.
	 *
	 * `stylesheets` also carries the system's version-scoped stylesheets for
	 * the running Nextcloud major, appended after its own. Shell geometry
	 * (header, sidebar, content offsets) leans on Nextcloud's markup and
	 * variables, which move between majors (NC 34 draws a 50px header, NC 35 a
	 * 44px one), so a design system lists such rules under
	 * `versioned_stylesheets`, keyed by major. An unlisted major gets none and
	 * keeps the stock shell.
	 *
	 * @param string $id The design system identifier.
	 *
	 * @return array{
	 *     id: string,
	 *     name: string,
	 *     description: string,
	 *     stylesheets: string[],
	 *     versioned_stylesheets?: array<string, string[]>,
	 *     icon_pack?: string|string[],
	 *     documentation_url?: string
	 * } The design system.
	 *
	 * @spec openspec/specs/css-architecture/spec.md
	 * @spec openspec/specs/lasuite-stack/spec.md
	 */
	public function getDesignSystem(string $id): array {
		$systems = $this->getDesignSystems();

		if (isset($systems[$id]) === true) {
			return $this->withVersionedStylesheets(system: $systems[$id]);
		}

		// Unknown design system — fall back to no stylesheets for safety.
		return [
			'id' => $id,
			'name' => $id,
			'description' => 'Unknown design system',
			'stylesheets' => [],
		];
	}//end getDesignSystem()

	/**
	 * The system with the stylesheets of this Nextcloud major version added to its own.
	 *
	 * @param array<string, mixed> $system The design system entry.
	 *
	 * @return array<string, mixed> The entry, `stylesheets` complete.
	 */
	private function withVersionedStylesheets(array $system): array {
		$system += ['stylesheets' => [], 'versioned_stylesheets' => []];
		$major = explode('.', $this->config->getSystemValueString('version', ''))[0];
		$versioned = (array)$system['versioned_stylesheets'] + [$major => []];
		$scoped = array_values(array_filter((array)$versioned[$major], 'is_string'));
		$system['stylesheets'] = array_merge((array)$system['stylesheets'], $scoped);

		return $system;
	}//end withVersionedStylesheets()

	/**
	 * Get metadata for a token set (including its design_system field).
	 *
	 * @param string $tokenSetId The token set identifier.
	 *
	 * @return array The token set metadata from token-sets.json (empty array if not found).
	 *
	 * @spec openspec/specs/css-architecture/spec.md
	 */
	public function getTokenSetMeta(string $tokenSetId): array {
		if ($this->tokenSetMeta === null) {
			$path = $this->getAppPath() . '/token-sets.json';
			$this->tokenSetMeta = $this->readJsonManifest(path: $path);
		}

		if (isset($this->tokenSetMeta[$tokenSetId]) === true) {
			return $this->tokenSetMeta[$tokenSetId];
		}

		return $this->customMeta->entry(tokenSetId: $tokenSetId);
	}//end getTokenSetMeta()

	/**
	 * Get a design system's icon pack, normalized to an ordered list.
	 *
	 * The `icon_pack` manifest field accepts either a single pack directory
	 * name (a string, one-element-list shorthand) or an ordered array of
	 * pack directory names. A design system with no `icon_pack` field (or an
	 * unknown design system id) returns `[]` — no pack served, Nextcloud
	 * stock icons apply.
	 *
	 * @param string $designSystemId The design system identifier.
	 *
	 * @return string[] The ordered pack directory list (empty when no pack is declared).
	 *
	 * @spec openspec/specs/icon-packs/spec.md
	 */
	public function getIconPacks(string $designSystemId): array {
		$system = $this->getDesignSystem(id: $designSystemId);

		return $this->icons->normalize(pack: $system['icon_pack'] ?? null);
	}//end getIconPacks()

	/**
	 * Resolve the active icon pack for a token set, highest precedence first:
	 * (1) a valid appconfig `icon_pack` admin override, (2) the token set's
	 * own `icon_pack` (a reserved per-set override field, honored when
	 * present — not shipped on any token set today), (3) the `icon_pack` of
	 * the token set's `design_system`, (4) `[]` (no pack).
	 *
	 * Always safe: an unknown token set, an unknown design system, or an
	 * override naming a non-existent pack directory degrades to falling
	 * through the chain rather than throwing.
	 *
	 * @param string $tokenSetId The active token set identifier.
	 *
	 * @return string[] The resolved ordered pack directory list (possibly empty).
	 *
	 * @spec openspec/specs/icon-packs/spec.md
	 */
	public function resolveActiveIconPacks(string $tokenSetId): array {
		$override = $this->icons->override(appPath: $this->getAppPath());
		if ($override !== []) {
			return $override;
		}

		$tokenSetMeta = $this->getTokenSetMeta(tokenSetId: $tokenSetId);

		// Reserved per-token-set override (future field) — honored when present.
		$tokenSetPack = $this->icons->normalize(pack: $tokenSetMeta['icon_pack'] ?? null);
		if ($tokenSetPack !== []) {
			return $tokenSetPack;
		}

		// An UNKNOWN token set (no manifest entry at all → empty meta) is not
		// themed, so it resolves to no pack.
		if ($tokenSetMeta === []) {
			return [];
		}

		// A KNOWN token set that merely OMITS design_system defaults to
		// `nldesign` — the same fallback TokenSetService::getAvailableTokenSets()
		// and Capabilities apply. Without this, the ~33 Dutch-government sets
		// that omit the field (rijkshuisstijl and the municipality sets carry
		// id/name/description/theming but no design_system) would resolve to NO
		// icon pack instead of the Dutch packs, silently breaking the
		// "Dutch government → Dutch icons" contract.
		return $this->getIconPacks(designSystemId: $this->icons->designSystemOf(meta: $tokenSetMeta));
	}//end resolveActiveIconPacks()

	/**
	 * Resolve an icon name to its `imagePath`-relative path within the
	 * active pack(s) for a token set — the first pack (in declared order)
	 * whose `img/icons/{pack}/{name}.svg` exists on disk wins.
	 *
	 * Rejects a `$name` containing a path separator or `..` by returning
	 * `null` (no path traversal outside `img/icons/`), and returns `null`
	 * when no active pack contains the name (or no pack is active).
	 *
	 * @param string $name The icon's basename, without the `.svg` suffix.
	 * @param string $tokenSetId The active token set identifier.
	 *
	 * @return string|null The `icons/{pack}/{name}.svg` path, or null.
	 *
	 * @spec openspec/specs/icon-packs/spec.md
	 */
	public function resolveIconPath(string $name, string $tokenSetId): ?string {
		if ($this->icons->isSafeIconName(name: $name) === false) {
			return null;
		}

		foreach ($this->resolveActiveIconPacks(tokenSetId: $tokenSetId) as $pack) {
			$file = $this->getAppPath() . '/img/icons/' . $pack . '/' . $name . '.svg';
			if (is_file($file) === true) {
				return 'icons/' . $pack . '/' . $name . '.svg';
			}
		}

		return null;
	}//end resolveIconPath()

	/**
	 * Whether a generated `css/tokens/dark/{id}.css` file exists for a token
	 * set. Reuses this service's existing `IAppManager` dependency so the
	 * bootstrap-time injection point (`Application::injectThemeCSS()`) does
	 * not need its own path-resolving dependency (see
	 * openspec/specs/dark-mode/spec.md).
	 *
	 * @param string $tokenSetId The token set identifier.
	 *
	 * @return bool True when the generated dark variant file exists.
	 *
	 * @spec openspec/specs/dark-mode/spec.md
	 */
	public function hasGeneratedDarkVariant(string $tokenSetId): bool {
		// An uploaded set's dark variant lives in app data; a shipped set's
		// ships with the release.
		if ($this->store !== null && str_starts_with($tokenSetId, 'custom-') === true) {
			return $this->store->exists(name: 'css/tokens/dark/' . $tokenSetId . '.css');
		}

		return is_file($this->getAppPath() . '/css/tokens/dark/' . $tokenSetId . '.css');
	}//end hasGeneratedDarkVariant()

	/**
	 * Get all design systems as a flat list (for API responses).
	 *
	 * @return array<array{
	 *     id: string,
	 *     name: string,
	 *     description: string,
	 *     stylesheets: string[],
	 *     versioned_stylesheets?: array<string, string[]>,
	 *     icon_pack?: string|string[],
	 *     documentation_url?: string
	 * }> List of design systems.
	 *
	 * @spec openspec/specs/css-architecture/spec.md
	 */
	public function getDesignSystemsList(): array {
		return array_values($this->getDesignSystems());
	}//end getDesignSystemsList()

	/**
	 * Read a JSON manifest file and index entries by their 'id' field.
	 *
	 * @param string $path Absolute path to the JSON file.
	 *
	 * @return array<string, array> Entries indexed by id.
	 *
	 * @spec openspec/specs/css-architecture/spec.md
	 */
	private function readJsonManifest(string $path): array {
		return (new IndexedJsonManifest())->read(path: $path);
	}//end readJsonManifest()
}//end class
