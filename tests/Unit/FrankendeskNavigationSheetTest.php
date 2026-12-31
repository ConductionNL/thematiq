<?php

/**
 * Unit tests for the navigation rules of css/token-overrides/frankendesk.css: the declarations the
 * frankendesk-token-set spec fixes for the Sidebar board (insets, spacing, foot seam, entries).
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
 * The sheet is read as text: each test finds the rule a scenario names and asserts the declaration.
 */
class FrankendeskNavigationSheetTest extends TestCase {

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
	 * The declaration block of the first rule whose selector text ends with the given tail.
	 *
	 * @param string $selectorTail Literal end of the selector, whitespace-insensitive.
	 *
	 * @return string The text between the rule's braces.
	 */
	private function block(string $selectorTail): string {
		$words   = preg_split('/\s+/', trim($selectorTail));
		$pattern = implode('\s*', array_map(static fn (string $word): string => preg_quote($word, '/'), $words));
		$matched = preg_match('/' . $pattern . '\s*\{([^}]*)\}/s', $this->sheet(), $found);
		$this->assertSame(expected: 1, actual: $matched, message: 'No rule ends its selector with ' . $selectorTail);

		return $found[1];
	}//end block()

	/**
	 * The seam hangs on the first block after the main list, never on the create-button body.
	 *
	 * @return void
	 */
	public function testTheFootSeamFollowsTheListAndNotTheBody(): void {
		$sheet = $this->sheet();
		$this->assertStringContainsString(needle: '.app-navigation__list + :not(:empty)::before', haystack: preg_replace('/\s+/', ' ', $sheet));
		$this->assertDoesNotMatchRegularExpression(
			pattern: '/\.app-navigation__body\s*\+\s*[^{]*::before/',
			string: $sheet
		);
	}//end testTheFootSeamFollowsTheListAndNotTheBody()

	/**
	 * The seam is the tricolore band, inset 10px from the rows' sides and 12px clear above and under.
	 *
	 * @return void
	 */
	public function testTheFootSeamIsTheBandInsetAsTheBoard(): void {
		$block = $this->block(selectorTail: '.app-navigation__list + :not(:empty)::before');

		$this->assertStringContainsString(needle: 'margin: 12px 10px', haystack: $block);
		$this->assertStringContainsString(needle: 'height: var(--frankendesk-workplace-band-height)', haystack: $block);
		$this->assertStringContainsString(needle: 'background: var(--frankendesk-workplace-band)', haystack: $block);
	}//end testTheFootSeamIsTheBandInsetAsTheBoard()

	/**
	 * Rows are 2px apart and a caption sits 22px under the group above it, except one that opens the list (the shared workplace layout zeroes that one).
	 *
	 * @return void
	 */
	public function testRowsAndCaptionsAreSpacedAsTheBoard(): void {
		$rows = $this->block(selectorTail: '.app-navigation-entry-wrapper + .app-navigation-entry-wrapper');
		$this->assertStringContainsString(needle: 'margin-top: 2px', haystack: $rows);

		$caption = $this->block(selectorTail: '#app-navigation-vue .app-navigation-caption');
		$this->assertStringContainsString(needle: 'margin-top: 22px', haystack: $caption);

		// The caption that opens the list loses its gap in the shared workplace layout, not here.
		$this->assertDoesNotMatchRegularExpression(
			pattern: '/\.app-navigation-caption:first-child\s*\{/',
			string: $this->sheet()
		);
		$layout = (string)file_get_contents(__DIR__ . '/../../css/workplace-layout.css');
		$this->assertMatchesRegularExpression(
			pattern: '/> \.app-navigation-caption:first-child,[^{]*\{\s*margin-top: 0/s',
			string: $layout
		);
	}//end testRowsAndCaptionsAreSpacedAsTheBoard()

	/**
	 * The create button, the lists and the caption names stand in as the Sidebar board draws them.
	 *
	 * @return void
	 */
	public function testButtonRowsAndCaptionsAreInsetAsTheBoard(): void {
		$button = $this->block(selectorTail: '#app-navigation-vue .cn-app-nav__primary-action');
		$this->assertStringContainsString(needle: 'padding: 20px 14px 14px', haystack: $button);

		$lists = $this->block(selectorTail: ':is(.app-navigation__list, .cn-app-nav__footer-list)');
		$this->assertStringContainsString(needle: 'gap: 0', haystack: $lists);
		$this->assertStringContainsString(needle: 'padding: 8px 14px', haystack: $lists);

		$name = $this->block(selectorTail: '#app-navigation-vue .app-navigation-caption__name');
		$this->assertStringContainsString(needle: 'padding-inline: 10px 0', haystack: $name);
	}//end testButtonRowsAndCaptionsAreInsetAsTheBoard()

	/**
	 * A caption is 700 weight capitals tracked 0.04em in the subtle grey.
	 *
	 * @return void
	 */
	public function testACaptionIsBoldTrackedCapitalsInTheSubtleGrey(): void {
		$name = $this->block(selectorTail: '#app-navigation-vue .app-navigation-caption__name');

		$this->assertStringContainsString(needle: '--thematiq-nav-caption-color: var(--frankendesk-workplace-subtle)', haystack: $name);
		$this->assertStringContainsString(needle: '--thematiq-nav-caption-weight: 700', haystack: $name);
		$this->assertStringContainsString(needle: '--thematiq-nav-caption-tracking: 0.04em', haystack: $name);
		$this->assertStringContainsString(needle: 'text-transform: uppercase', haystack: $name);

		// The 12px size is the shared caption rule's, which the set switches on and does not override.
		$this->assertStringContainsString(needle: '--thematiq-nav-caption-fixed: 1;', haystack: $this->sheet());
		$this->assertStringNotContainsString(needle: '--thematiq-nav-caption-size', haystack: $this->sheet());
		$this->assertMatchesRegularExpression(
			pattern: '/font-size: var\(--thematiq-nav-caption-size, 12px\)/',
			string: (string) file_get_contents(__DIR__ . '/../../css/component-scopes.css')
		);
	}//end testACaptionIsBoldTrackedCapitalsInTheSubtleGrey()

	/**
	 * An entry is 40px high, 12px in, 15px, with a 12px gap and a 20px icon.
	 *
	 * @return void
	 */
	public function testAnEntryFollowsTheBoard(): void {
		$sheet = $this->sheet();

		foreach ([
			'--thematiq-nav-entry-height: 40px',
			'--thematiq-nav-inset: 12px',
			'--thematiq-nav-font-size: 15px',
			'--thematiq-nav-gap: 12px',
			'--thematiq-nav-icon-size: 20px',
		] as $declaration) {
			$this->assertStringContainsString(needle: $declaration, haystack: $sheet);
		}
	}//end testAnEntryFollowsTheBoard()

	/**
	 * The light roles keep muted and subtle at #666666; the dark scopes use the DSFR dark surfaces.
	 *
	 * @return void
	 */
	public function testTheWorkplaceRolesAreTheBoardsInLightAndDark(): void {
		$sheet = $this->sheet();

		// The light values are declared before the first dark scope opens.
		$darkAt = strpos($sheet, 'prefers-color-scheme: dark');
		$this->assertNotFalse(condition: $darkAt);
		$light = substr($sheet, 0, $darkAt);
		$this->assertStringContainsString(needle: '--frankendesk-workplace-muted: #666666', haystack: $light);
		$this->assertStringContainsString(needle: '--frankendesk-workplace-subtle: #666666', haystack: $light);

		// Each dark scope (OS preference, explicit dark theme) carries the same six values.
		$dark = [
			'ground' => '#161616',
			'card'   => '#1e1e1e',
			'field'  => '#242424',
			'line'   => '#3a3a3a',
			'link'   => '#8585f6',
			'muted'  => '#929292',
		];
		foreach ($dark as $role => $value) {
			$count = preg_match_all('/--frankendesk-workplace-' . $role . ':\s*' . preg_quote($value, '/') . ';/', $sheet);
			$this->assertGreaterThanOrEqual(minimum: 2, actual: $count, message: 'dark ' . $role . ' ' . $value);
		}
	}//end testTheWorkplaceRolesAreTheBoardsInLightAndDark()
}//end class
