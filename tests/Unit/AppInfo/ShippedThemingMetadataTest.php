<?php

/**
 * The theming metadata of the shipped token sets: what the sync dialog reads from token-sets.json.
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
 * Reads the real token-sets.json and checks every `theming` object against the theming-sync spec.
 *
 * @spec openspec/specs/theming-sync/spec.md
 */
class ShippedThemingMetadataTest extends TestCase {

	private const HEX = '/^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/';

	/**
	 * The app root.
	 *
	 * @return string The path without a trailing slash.
	 */
	private function root(): string {
		return dirname(__DIR__, 3);
	}//end root()

	/**
	 * The theming object of every shipped set, by set id.
	 *
	 * @return array<string, array<string, string>> The theming objects.
	 */
	private function theming(): array {
		$entries = json_decode((string)file_get_contents($this->root() . '/token-sets.json'), true);
		$this->assertIsArray(actual: $entries);

		$byId = [];
		foreach ($entries as $entry) {
			$byId[(string)$entry['id']] = (array)($entry['theming'] ?? []);
		}

		return $byId;
	}//end theming()

	/**
	 * Scenario: Token set with full theming metadata. rijkshuisstijl carries both colours and a logo.
	 *
	 * @spec openspec/specs/theming-sync/spec.md#scenario-token-set-with-full-theming-metadata
	 *
	 * @return void
	 */
	public function testRijkshuisstijlCarriesFullThemingMetadata(): void {
		$theming = $this->theming()['rijkshuisstijl'] ?? [];

		$this->assertSame(expected: '#154273', actual: ($theming['primary_color'] ?? null));
		$this->assertMatchesRegularExpression(pattern: self::HEX, string: (string)($theming['background_color'] ?? ''));
		$this->assertSame(expected: 'img/logos/rijkshuisstijl.svg', actual: ($theming['logo'] ?? null));
	}//end testRijkshuisstijlCarriesFullThemingMetadata()

	/**
	 * Scenario: Token set with logo and background theming. Every logo, dark logo and background of a set sits
	 * in its own directory, is a file that exists, and every colour is valid hex.
	 *
	 * @spec openspec/specs/theming-sync/spec.md#scenario-token-set-with-logo-and-background-theming
	 *
	 * @return void
	 * @spec openspec/specs/theming-sync-dialog/spec.md#scenario-logo-file-stored-correctly
	 * @spec openspec/specs/theming-sync-dialog/spec.md#scenario-background-file-stored-correctly
	 */
	public function testEveryShippedImagePathIsInItsDirectoryAndExists(): void {
		$directories = ['logo' => 'img/logos/', 'logo_dark' => 'img/logos/', 'background' => 'img/backgrounds/'];
		$checked = 0;

		foreach ($this->theming() as $id => $theming) {
			foreach ($directories as $key => $directory) {
				if (isset($theming[$key]) === false) {
					continue;
				}

				$this->assertStringStartsWith(prefix: $directory, string: $theming[$key], message: "$id $key");
				$this->assertStringNotContainsString(needle: '..', haystack: $theming[$key], message: "$id $key");
				$this->assertFileExists(filename: $this->root() . '/' . $theming[$key], message: "$id $key");
				$checked++;
			}

			foreach (['primary_color', 'background_color'] as $colour) {
				if (isset($theming[$colour]) === true) {
					$this->assertMatchesRegularExpression(pattern: self::HEX, string: $theming[$colour], message: "$id $colour");
				}
			}
		}

		$this->assertGreaterThan(minimum: 0, actual: $checked);
	}//end testEveryShippedImagePathIsInItsDirectoryAndExists()
}//end class
