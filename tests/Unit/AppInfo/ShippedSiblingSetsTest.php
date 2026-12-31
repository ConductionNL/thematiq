<?php

/**
 * The manifest entries and CSS files of the La Suite, Cunningham and stock Nextcloud token sets.
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V.
 *
 * @category  Test
 * @package   OCA\Thematiq\Tests\Unit\AppInfo
 * @author    Conduction <info@conduction.nl>
 * @copyright 2026 Conduction B.V.
 * @license   EUPL-1.2 https://joinup.ec.europa.eu/collection/eupl/eupl-text-eupl-12
 * @link      https://github.com/ConductionNL/thematiq
 */

declare(strict_types=1);

namespace OCA\Thematiq\Tests\Unit\AppInfo;

use PHPUnit\Framework\TestCase;

/**
 * Reads the real token-sets.json and css/tokens/ for the sibling sets.
 *
 * @spec openspec/specs/token-sets/spec.md
 */
class ShippedSiblingSetsTest extends TestCase {

	/**
	 * The app root.
	 *
	 * @return string The path without a trailing slash.
	 */
	private function root(): string {
		return dirname(__DIR__, 3);
	}//end root()

	/**
	 * One manifest entry by id.
	 *
	 * @param string $id The set id.
	 *
	 * @return array<string, mixed> The entry.
	 */
	private function entry(string $id): array {
		$entries = json_decode((string)file_get_contents($this->root() . '/token-sets.json'), true);
		$this->assertIsArray(actual: $entries);
		foreach ($entries as $entry) {
			if (($entry['id'] ?? null) === $id) {
				return $entry;
			}
		}

		$this->fail(message: 'no manifest entry for ' . $id);
	}//end entry()

	/**
	 * The CSS of one shipped set.
	 *
	 * @param string $id The set id.
	 *
	 * @return string The file content.
	 */
	private function css(string $id): string {
		$path = $this->root() . '/css/tokens/' . $id . '.css';
		$this->assertFileExists(filename: $path);

		return (string)file_get_contents($path);
	}//end css()

	/**
	 * The declarations of a set's CSS, with comments stripped.
	 *
	 * @param string $css The file content.
	 *
	 * @return array{selectors: array<int, string>, properties: array<int, string>} The selectors and the declared property names.
	 */
	private function parts(string $css): array {
		$bare = (string)preg_replace('#/\*.*?\*/#s', '', $css);
		preg_match_all('/([^{}]+)\{/', $bare, $selectors);
		preg_match_all('/(--[a-z0-9-]+)\s*:/i', $bare, $properties);

		return [
			'selectors' => array_map('trim', $selectors[1]),
			'properties' => $properties[1],
		];
	}//end parts()

	/**
	 * The lasuite entry declares its design system and brand colours and no logo.
	 *
	 * @return void
	 * @spec openspec/specs/token-sets/spec.md#scenario-la-suite-set-manifest-entry
	 */
	public function testTheLaSuiteEntryPinsTheVioletAndHasNoLogo(): void {
		$entry = $this->entry(id: 'lasuite');

		$this->assertSame(expected: 'lasuite', actual: $entry['design_system']);
		$this->assertSame(expected: '#4844AD', actual: $entry['theming']['primary_color']);
		$this->assertSame(expected: '#FFFFFF', actual: $entry['theming']['background_color']);
		$this->assertArrayNotHasKey(key: 'logo', array: $entry);
		$this->assertArrayNotHasKey(key: 'logo', array: $entry['theming']);
	}//end testTheLaSuiteEntryPinsTheVioletAndHasNoLogo()

	/**
	 * The lasuite CSS file declares only --nldesign-* properties on :root.
	 *
	 * @return void
	 * @spec openspec/specs/token-sets/spec.md#scenario-la-suite-token-set-file-is-a-standard-layer-3-set
	 */
	public function testTheLaSuiteFileDeclaresOnlyNldesignPropertiesOnRoot(): void {
		$parts = $this->parts(css: $this->css(id: 'lasuite'));

		$this->assertSame(expected: [':root'], actual: array_values(array_unique($parts['selectors'])));
		$this->assertNotEmpty(actual: $parts['properties']);
		foreach ($parts['properties'] as $property) {
			$this->assertStringStartsWith(prefix: '--nldesign-', string: $property);
		}
	}//end testTheLaSuiteFileDeclaresOnlyNldesignPropertiesOnRoot()

	/**
	 * The cunningham entry pins the blue base and has no logo.
	 *
	 * @return void
	 * @spec openspec/specs/token-sets/spec.md#scenario-cunningham-blue-base-set-manifest-entry-optional-sibling
	 * @spec openspec/specs/css-architecture/spec.md#scenario-cunningham-blue-base-design-system-resolves
	 */
	public function testTheCunninghamEntryPinsTheBlueBaseAndHasNoLogo(): void {
		$entry = $this->entry(id: 'cunningham');

		$this->assertSame(expected: 'cunningham', actual: $entry['design_system']);
		$this->assertSame(expected: '#1A509F', actual: $entry['theming']['primary_color']);
		$this->assertSame(expected: '#E1E2E5', actual: $entry['theming']['background_color']);
		$this->assertArrayNotHasKey(key: 'logo', array: $entry);
		$this->assertArrayNotHasKey(key: 'logo', array: $entry['theming']);
	}//end testTheCunninghamEntryPinsTheBlueBaseAndHasNoLogo()

	/**
	 * The cunningham file is a --nldesign-* set whose background-dark matches the manifest background.
	 *
	 * @return void
	 */
	public function testTheCunninghamFileIsALayerThreeSetMatchingItsManifest(): void {
		$css = $this->css(id: 'cunningham');
		$parts = $this->parts(css: $css);

		$this->assertSame(expected: [':root'], actual: array_values(array_unique($parts['selectors'])));
		$nldesign = array_filter($parts['properties'], static fn (string $property): bool => str_starts_with($property, '--nldesign-'));
		$this->assertGreaterThan(minimum: 20, actual: count($nldesign));

		$this->assertMatchesRegularExpression(
			pattern: '/--nldesign-color-background-dark\s*:\s*#E1E2E5/i',
			string: $css
		);
	}//end testTheCunninghamFileIsALayerThreeSetMatchingItsManifest()

	/**
	 * The stock nextcloud set declares the "none" design system.
	 *
	 * @return void
	 */
	public function testTheStockNextcloudSetDeclaresNoDesignSystem(): void {
		$this->assertSame(expected: 'none', actual: $this->entry(id: 'nextcloud')['design_system']);
	}//end testTheStockNextcloudSetDeclaresNoDesignSystem()

	/**
	 * Every manifest design system names a design system that design-systems.json defines.
	 *
	 * @return void
	 * @spec openspec/specs/token-sets/spec.md#scenario-manifest-entry-with-full-metadata
	 */
	public function testEveryDeclaredDesignSystemIsDefined(): void {
		$systems = json_decode((string)file_get_contents($this->root() . '/design-systems.json'), true);
		$this->assertIsArray(actual: $systems);
		$ids = [];
		foreach ($systems as $system) {
			$ids[] = $system['id'] ?? null;
		}

		foreach (['none', 'nldesign', 'lasuite', 'cunningham'] as $needed) {
			$this->assertContains(needle: $needed, haystack: $ids);
		}

		$entries = json_decode((string)file_get_contents($this->root() . '/token-sets.json'), true);
		foreach ($entries as $entry) {
			if (isset($entry['design_system']) === true) {
				$this->assertContains(needle: $entry['design_system'], haystack: $ids, message: 'design system of ' . $entry['id']);
			}
		}
	}//end testEveryDeclaredDesignSystemIsDefined()
}//end class
