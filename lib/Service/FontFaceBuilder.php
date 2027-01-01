<?php

/**
 * Writes the generated font stylesheet: @font-face rules and the font token overrides.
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
 * @spec openspec/specs/custom-fonts/spec.md
 */

declare(strict_types=1);

namespace OCA\Thematiq\Service;

use OCP\IURLGenerator;

/**
 * Builds the stylesheet for the stored fonts and the bundled library fonts:
 * one `@font-face` rule per font and a `:root` override per role. Names are
 * CSS-string escaped before they are interpolated. It only reads.
 *
 * @spec openspec/specs/custom-fonts/spec.md
 */
final class FontFaceBuilder {

	/**
	 * Constructor.
	 *
	 * @param IURLGenerator $urlGenerator Builds the font URLs.
	 * @param BundledFontLibrary $library The bundled font families.
	 */
	public function __construct(
		private readonly IURLGenerator $urlGenerator,
		private readonly BundledFontLibrary $library,
	) {
	}//end __construct()

	/**
	 * Build the stylesheet from the stored fonts and the roles of library fonts.
	 *
	 * @param array<array-key, mixed> $manifest The font manifest, indexed by id.
	 * @param array<array-key, string> $libraryRoles The library font name by role.
	 *
	 * @return string The stylesheet.
	 *
	 * @spec openspec/specs/custom-fonts/spec.md
	 */
	public function build(array $manifest, array $libraryRoles): string {
		$entries = $this->manifestEntries(manifest: $manifest);
		$roleMap = $this->roleMap(libraryRoles: $libraryRoles, entries: $entries);
		$faces = array_merge($this->libraryFaces(libraryRoles: $libraryRoles), $this->manifestFaces(entries: $entries));

		$css = implode(PHP_EOL, $faces) . PHP_EOL;
		$css .= $this->buildRootOverride(cssVariable: '--nldesign-font-family', family: $roleMap['body']);
		$css .= $this->buildRootOverride(cssVariable: '--nldesign-typography-heading-font-family', family: $roleMap['heading']);

		return $css;
	}//end build()

	/**
	 * The escaped name and role of every manifest entry, in manifest order.
	 *
	 * @param array<array-key, mixed> $manifest The font manifest.
	 *
	 * @return array<int, array{id: string, escaped: string, role: string}> The entries.
	 */
	private function manifestEntries(array $manifest): array {
		$entries = [];
		foreach ($manifest as $id => $entry) {
			[$name, $role] = $this->resolveEntryNameAndRole(entry: $entry, id: (string)$id);
			$entries[] = ['id' => (string)$id, 'escaped' => $this->escapeCssString(value: $name), 'role' => $role];
		}

		return $entries;
	}//end manifestEntries()

	/**
	 * The escaped family each role uses: a library font wins, a stored font fills a role that is still free.
	 *
	 * @param array<array-key, string> $libraryRoles The library font name by role.
	 * @param array<int, array{id: string, escaped: string, role: string}> $entries The manifest entries.
	 *
	 * @return array<array-key, string|null> The escaped family by role, null where none is set.
	 */
	private function roleMap(array $libraryRoles, array $entries): array {
		$roleMap = [
			'body' => null,
			'heading' => null,
		];
		foreach ($libraryRoles as $role => $name) {
			$roleMap[$role] = $this->escapeCssString(value: $name);
		}

		foreach ($entries as $entry) {
			if (array_key_exists($entry['role'], $roleMap) === true && $roleMap[$entry['role']] === null) {
				$roleMap[$entry['role']] = $entry['escaped'];
			}
		}

		return $roleMap;
	}//end roleMap()

	/**
	 * The font-face rules of the library fonts, one per distinct font.
	 *
	 * @param array<array-key, string> $libraryRoles The library font name by role.
	 *
	 * @return array<int, string> The rules.
	 */
	private function libraryFaces(array $libraryRoles): array {
		$faces = [];
		foreach (array_unique($libraryRoles) as $name) {
			$faces[] = $this->buildLibraryFaceRules(name: $name, escapedName: $this->escapeCssString(value: $name));
		}

		return $faces;
	}//end libraryFaces()

	/**
	 * The font-face rules of the stored fonts.
	 *
	 * @param array<int, array{id: string, escaped: string, role: string}> $entries The manifest entries.
	 *
	 * @return array<int, string> The rules.
	 */
	private function manifestFaces(array $entries): array {
		$faces = [];
		foreach ($entries as $entry) {
			$faces[] = $this->buildFontFaceRule(id: $entry['id'], escapedName: $entry['escaped']);
		}

		return $faces;
	}//end manifestFaces()

	/**
	 * Resolve the display name and role of a manifest entry, defaulting
	 * defensively when the entry is malformed (not an array).
	 *
	 * @param mixed $entry The raw manifest entry.
	 * @param string $id The font id (fallback display name).
	 *
	 * @return array{0: string, 1: string} The `[name, role]` pair.
	 *
	 * @spec openspec/specs/custom-fonts/spec.md
	 */
	private function resolveEntryNameAndRole($entry, string $id): array {
		if (is_array($entry) === false) {
			return [$id, 'body'];
		}

		return [(string)($entry['name'] ?? $id), (string)($entry['role'] ?? 'body')];
	}//end resolveEntryNameAndRole()

	/**
	 * Build the `@font-face` rules of a bundled family, one per face, from
	 * the app's own font files.
	 *
	 * @param string $name The family name, as the library lists it.
	 * @param string $escapedName The CSS-escaped family name.
	 *
	 * @return string The `@font-face` rules.
	 *
	 * @spec openspec/specs/custom-fonts/spec.md#requirement-an-administrator-picks-a-font-from-an-approved-library
	 */
	private function buildLibraryFaceRules(string $name, string $escapedName): string {
		$rules = [];
		foreach (($this->library->family(name: $name)['faces'] ?? []) as $face) {
			$url = $this->urlGenerator->linkTo('thematiq', $face['file']);
			$rules[] = '@font-face {' . PHP_EOL
				. '	font-family: "' . $escapedName . '";' . PHP_EOL
				. '	src: url(\'' . $url . '\') format(\'woff2\');' . PHP_EOL
				. '	font-weight: ' . $face['weight'] . ';' . PHP_EOL
				. '	font-style: ' . $face['style'] . ';' . PHP_EOL
				. '	font-display: swap;' . PHP_EOL
				. '}';
		}

		return implode(PHP_EOL, $rules);
	}//end buildLibraryFaceRules()

	/**
	 * Build a single `@font-face` rule for a stored font.
	 *
	 * @param string $id The font id (used to build the serve URL).
	 * @param string $escapedName The CSS-escaped display name.
	 *
	 * @return string The `@font-face` rule.
	 *
	 * @spec openspec/specs/custom-fonts/spec.md
	 */
	private function buildFontFaceRule(string $id, string $escapedName): string {
		$url = $this->urlGenerator->linkToRoute('thematiq.font.serve', ['id' => $id]);

		return '@font-face {' . PHP_EOL
			. '	font-family: "' . $escapedName . '";' . PHP_EOL
			. '	src: url(\'' . $url . '\') format(\'woff2\');' . PHP_EOL
			. '	font-display: swap;' . PHP_EOL
			. '}';
	}//end buildFontFaceRule()

	/**
	 * Build a `:root` override for a font token, preserving the Fira Sans
	 * fallback chain after the uploaded family.
	 *
	 * @param string $cssVariable The `--nldesign-*` custom property name.
	 * @param string|null $family The escaped uploaded family, or null
	 *                            when no font is assigned to this role
	 *                            (no override is emitted).
	 *
	 * @return string The `:root { ... }` block, or an empty string.
	 *
	 * @spec openspec/specs/custom-fonts/spec.md
	 */
	private function buildRootOverride(string $cssVariable, ?string $family): string {
		if ($family === null) {
			return '';
		}

		return ':root {' . PHP_EOL
			. '	' . $cssVariable . ': "' . $family . '", ' . FontService::DEFAULT_FONT_FAMILY . ';' . PHP_EOL
			. '}' . PHP_EOL;
	}//end buildRootOverride()


	/**
	 * CSS-escape a string for interpolation into a double-quoted CSS string
	 * literal (backslash first, then quote — so the inserted escapes are
	 * never themselves re-escaped).
	 *
	 * @param string $value The raw value.
	 *
	 * @return string The escaped value.
	 *
	 * @spec openspec/specs/custom-fonts/spec.md
	 */
	private function escapeCssString(string $value): string {
		$escaped = str_replace('\\', '\\\\', $value);

		return str_replace('"', '\\"', $escaped);
	}//end escapeCssString()
}//end class
