<?php

/**
 * Unit tests for the dark scheme of css/token-overrides/frankendesk.css: the DSFR dark surfaces
 * and the button pair the frankendesk-token-set spec fixes for both dark scopes.
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V.
 *
 * @spec openspec/specs/frankendesk-token-set/spec.md
 */

declare(strict_types=1);

namespace OCA\Thematiq\Tests\Unit;

use PHPUnit\Framework\TestCase;

/**
 * The sheet is read as text: the dark roles are looked up per role and the button contrast is computed.
 */
class FrankendeskDarkSchemeTest extends TestCase {

	/**
	 * The sheet's text.
	 *
	 * @return string The stylesheet.
	 */
	private function sheet(): string {
		$path = __DIR__ . '/../../css/token-overrides/frankendesk.css';
		$this->assertFileExists(filename: $path);

		return (string)file_get_contents($path);
	}//end sheet()

	/**
	 * The text of the sheet from its first dark scope on.
	 *
	 * @return string The dark scopes.
	 */
	private function darkScopes(): string {
		$sheet  = $this->sheet();
		$darkAt = strpos($sheet, 'prefers-color-scheme: dark');
		$this->assertNotFalse(condition: $darkAt);

		return substr($sheet, $darkAt);
	}//end darkScopes()

	/**
	 * The value a dark scope gives a workplace role, per occurrence.
	 *
	 * @param string $role The role name without the prefix.
	 *
	 * @return array<int, string> The values, one per declaration.
	 */
	private function darkValues(string $role): array {
		preg_match_all('/--frankendesk-workplace-' . preg_quote($role, '/') . ':\s*(#[0-9a-f]{6});/i', $this->darkScopes(), $found);

		return $found[1];
	}//end darkValues()

	/**
	 * WCAG relative luminance of a #rrggbb colour.
	 *
	 * @param string $hex The colour.
	 *
	 * @return float The luminance.
	 */
	private function luminance(string $hex): float {
		$channels = array_map(
			static function (string $part): float {
				$value = hexdec($part) / 255;

				if ($value <= 0.03928) {
					return ($value / 12.92);
				}

				return ((($value + 0.055) / 1.055) ** 2.4);
			},
			str_split(ltrim($hex, '#'), 2)
		);

		return ((0.2126 * $channels[0]) + (0.7152 * $channels[1]) + (0.0722 * $channels[2]));
	}//end luminance()

	/**
	 * Both dark scopes give the ground, card, link and button the DSFR dark values.
	 *
	 * @return void
	 * @spec openspec/specs/frankendesk-token-set/spec.md#scenario-the-dark-scheme-follows-the-dsfr-dark
	 * @spec openspec/specs/frankendesk-token-set/spec.md#scenario-the-dark-scopes-use-the-dsfr-dark-surfaces
	 */
	public function testBothDarkScopesGiveTheWorkplaceRolesTheDsfrDarkValues(): void {
		$expected = [
			'ground' => '#161616',
			'card'   => '#1e1e1e',
			'link'   => '#8585f6',
			'button' => '#8585f6',
		];
		foreach ($expected as $role => $value) {
			$values = $this->darkValues(role: $role);
			$this->assertCount(expectedCount: 2, haystack: $values, message: 'dark scopes declaring ' . $role);
			$this->assertSame(expected: [$value, $value], actual: $values, message: 'dark ' . $role);
		}
	}//end testBothDarkScopesGiveTheWorkplaceRolesTheDsfrDarkValues()

	/**
	 * Both dark scopes give the field, line and muted text the DSFR dark surface values.
	 *
	 * @spec openspec/specs/frankendesk-token-set/spec.md#requirement-la-frankendesk-follows-la-suites-contextual-roles
	 *
	 * @return void
	 */
	public function testBothDarkScopesGiveTheSurfaceRolesTheDsfrDarkValues(): void {
		$expected = [
			'field' => '#242424',
			'line'  => '#3a3a3a',
			'muted' => '#929292',
		];
		foreach ($expected as $role => $value) {
			$values = $this->darkValues(role: $role);
			$this->assertCount(expectedCount: 2, haystack: $values, message: 'dark scopes declaring ' . $role);
			$this->assertSame(expected: [$value, $value], actual: $values, message: 'dark ' . $role);
		}
	}//end testBothDarkScopesGiveTheSurfaceRolesTheDsfrDarkValues()

	/**
	 * The button text #000091 reaches 4.5:1 on the dark button in both scopes.
	 *
	 * @return void
	 */
	public function testTheDarkButtonTextReachesFourPointFiveToOne(): void {
		$texts = $this->darkValues(role: 'button-text');
		$this->assertSame(expected: ['#000091', '#000091'], actual: $texts);

		$buttons = $this->darkValues(role: 'button');
		foreach ($buttons as $button) {
			$light = max($this->luminance(hex: $button), $this->luminance(hex: '#000091'));
			$dark  = min($this->luminance(hex: $button), $this->luminance(hex: '#000091'));
			$this->assertGreaterThanOrEqual(minimum: 4.5, actual: (($light + 0.05) / ($dark + 0.05)), message: 'button ' . $button);
		}
	}//end testTheDarkButtonTextReachesFourPointFiveToOne()
}//end class
