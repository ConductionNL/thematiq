<?php

/**
 * Thematiq export layers.
 *
 * A DTCG document thematiq itself exported is imported without the conversion rules:
 * every declaration comes back under its own name, so a round trip is exact. Only the
 * brand palette moves to the new set's prefix (the validator accepts no other), and every
 * `var()` pointing at a moved name follows it.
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
 * @spec openspec/specs/token-set-dtcg-export/spec.md#requirement-a-thematiq-round-trip-is-exact
 */

declare(strict_types=1);

namespace OCA\Thematiq\Service;

/**
 * Split an exported set's declarations into the three emitted layers.
 *
 * @spec openspec/specs/token-set-dtcg-export/spec.md#requirement-a-thematiq-round-trip-is-exact
 */
class ThematiqExportLayers {

	/**
	 * How a declaration is reported: kept as exported (0), or re-prefixed into the new palette (1).
	 *
	 * @var array<int, array{action: string, reason: string}>
	 */
	private const OUTCOME = [
		['action' => 'kept', 'reason' => 'thematiq-export'],
		['action' => 'adapted', 'reason' => 'palette-reprefixed'],
	];

	/**
	 * Split, rename the palette, and report each declaration.
	 *
	 * @param array<string, string> $declarations Name => value, as the export carried them.
	 * @param string $slug The new set's slug.
	 * @param array<int, array<string, mixed>> $report The conversion report, appended to.
	 *
	 * @return array{palette: array<string, string>, component: array<string, string>, semantic: array<string, string>}
	 *
	 * @spec openspec/specs/token-set-dtcg-export/spec.md#requirement-a-thematiq-round-trip-is-exact
	 */
	public function split(array $declarations, string $slug, array &$report): array {
		$renames = $this->paletteRenames(names: array_keys($declarations), slug: $slug);

		$layers = ['palette' => [], 'component' => [], 'semantic' => []];
		foreach ($declarations as $name => $value) {
			$target = ($renames[$name] ?? $name);
			$value = $this->followRenames(value: $value, renames: $renames);
			$layers[$this->layerOf(name: $name)][$target] = $value;
			$report[] = ['source' => $name, 'target' => $target] + self::OUTCOME[(int)($target !== $name)] + ['value' => $value];
		}

		return $layers;
	}//end split()

	/**
	 * The palette names that do not carry the new set's slug yet, and the name each gets.
	 *
	 * @param array<int, string> $names The declared names.
	 * @param string $slug The new set's slug.
	 *
	 * @return array<string, string> Old name => new name.
	 */
	private function paletteRenames(array $names, string $slug): array {
		$renames = [];
		foreach ($names as $name) {
			if ($this->layerOf(name: $name) === 'palette' && str_starts_with($name, '--' . $slug . '-') === false) {
				$renames[$name] = '--' . $slug . '-' . (string)(explode('-', ltrim($name, '-'), 2)[1] ?? '');
			}
		}

		return $renames;
	}//end paletteRenames()

	/**
	 * Which layer a name belongs to.
	 *
	 * @param string $name The custom property.
	 *
	 * @return string palette, component or semantic.
	 */
	private function layerOf(string $name): string {
		// The shell values with no token of their own in a set (`--thematiq-shell-text`, written by
		// the OpenProject plugin) keep their name, like the rest of the vocabulary.
		if (str_starts_with($name, '--nldesign-') === true || str_starts_with($name, '--thematiq-shell-') === true) {
			return 'semantic';
		}

		foreach (TokenSetConverterService::COMPONENT_PREFIXES as $prefix) {
			if (str_starts_with($name, $prefix) === true) {
				return 'component';
			}
		}

		return 'palette';
	}//end layerOf()

	/**
	 * Point every `var()` at a moved name's new name.
	 *
	 * @param string $value The value.
	 * @param array<string, string> $renames Old name => new name.
	 *
	 * @return string
	 */
	private function followRenames(string $value, array $renames): string {
		return (string)preg_replace_callback(
			'/var\(\s*(--[A-Za-z0-9_-]+)/',
			static fn (array $match): string => 'var(' . ($renames[$match[1]] ?? $match[1]),
			$value
		);
	}//end followRenames()
}//end class
