<?php

/**
 * Unit tests for css/token-overrides/frankendesk.css: the declarations the frankendesk-token-set
 * spec fixes on the workplace layer.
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
class FrankendeskWorkplaceSheetTest extends TestCase {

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
	 * The declaration block of the first rule whose selector line matches.
	 *
	 * @param string $selectorPattern Regex for the selector text, without delimiters.
	 *
	 * @return string The text between the rule's braces.
	 */
	private function block(string $selectorPattern): string {
		$matched = preg_match('/' . $selectorPattern . '\s*\{([^}]*)\}/s', $this->sheet(), $found);
		$this->assertSame(expected: 1, actual: $matched, message: 'No rule matches ' . $selectorPattern);

		return $found[1];
	}//end block()

	/**
	 * The focus ring is one 2px ring with a 2px gap in the card colour, and no outline.
	 *
	 * @return void
	 */
	public function testTheFocusRingIsTwoPixelsWithACardColouredGap(): void {
		$block = $this->block(selectorPattern: ':focus-visible');

		$this->assertMatchesRegularExpression(
			pattern: '/box-shadow:\s*0 0 0 2px var\(--frankendesk-workplace-card\),\s*0 0 0 4px var\(--nldesign-focus-ring-color, #0a76f6\)/',
			string: $block
		);
		$this->assertStringContainsString(needle: 'outline: none', haystack: $block);
	}//end testTheFocusRingIsTwoPixelsWithACardColouredGap()

	/**
	 * The bar opens with the band: drawn at the top edge, the band's height high, over a 68px bar.
	 *
	 * @return void
	 */
	public function testTheBarOpensWithTheBand(): void {
		$after = $this->block(selectorPattern: '#header::after');
		$this->assertStringContainsString(needle: 'top: 0', haystack: $after);
		$this->assertStringContainsString(needle: 'height: var(--frankendesk-workplace-band-height, 4px)', haystack: $after);
		$this->assertStringContainsString(needle: 'background: var(--frankendesk-workplace-band)', haystack: $after);

		$bar = $this->block(selectorPattern: ':root body:not\(#body-login\) #header');
		$this->assertStringContainsString(needle: '--thematiq-bar-inset-top: var(--frankendesk-workplace-band-height, 4px)', haystack: $bar);
		$this->assertStringContainsString(needle: '--header-height: 68px', haystack: $this->sheet());
	}//end testTheBarOpensWithTheBand()

	/**
	 * The bar pads 24px at its start, only from 513px up.
	 *
	 * @return void
	 */
	public function testTheBarPadsTwentyFourPixelsAtItsStartFrom513Pixels(): void {
		$matched = preg_match(
			'/@media \(min-width: 513px\) \{\s*:root body:not\(#body-login\) #header \{\s*padding-inline-start: 24px !important;/',
			$this->sheet()
		);

		$this->assertSame(expected: 1, actual: $matched);
	}//end testTheBarPadsTwentyFourPixelsAtItsStartFrom513Pixels()

	/**
	 * Both dark scopes name the white emblem and the DSFR dark roles.
	 *
	 * @return void
	 */
	public function testBothDarkScopesWearTheWhiteEmblemAndTheDsfrDarkRoles(): void {
		$sheet = $this->sheet();

		$this->assertSame(
			expected: 2,
			actual: substr_count(haystack: $sheet, needle: "--frankendesk-workplace-emblem: url('../../img/logos/frankendesk-emblem-white.svg');")
		);
		$roles = ['--frankendesk-workplace-ground: #161616;', '--frankendesk-workplace-card: #1e1e1e;', '--frankendesk-workplace-link: #8585f6;'];
		foreach ($roles as $role) {
			$this->assertSame(expected: 2, actual: substr_count(haystack: $sheet, needle: $role), message: $role);
		}
	}//end testBothDarkScopesWearTheWhiteEmblemAndTheDsfrDarkRoles()

	/**
	 * Both brand rules draw the workplace emblem before the set's emblem url, 41px by 36px.
	 *
	 * @return void
	 */
	public function testBothBrandRulesDrawTheWorkplaceEmblemFirstAtTheBoardSize(): void {
		foreach (['a\.thematiq-brand::before', '\.cn-brand-bar__brand::before'] as $selector) {
			$block = $this->block(selectorPattern: $selector);
			$this->assertStringContainsString(needle: 'width: 41px', haystack: $block, message: $selector);
			$this->assertStringContainsString(needle: 'height: 36px', haystack: $block, message: $selector);
			$this->assertMatchesRegularExpression(
				pattern: '/var\(\s*--frankendesk-workplace-emblem,\s*var\(--nldesign-emblem-url/',
				string: $block,
				message: $selector
			);
		}
	}//end testBothBrandRulesDrawTheWorkplaceEmblemFirstAtTheBoardSize()

	/**
	 * The sheet never sets the caption to the slogan.
	 *
	 * @return void
	 */
	public function testTheSheetNeverSetsTheCaptionToTheSlogan(): void {
		$this->assertDoesNotMatchRegularExpression(
			pattern: '/--thematiq-brand-caption:\s*slogan/',
			string: $this->sheet()
		);
	}//end testTheSheetNeverSetsTheCaptionToTheSlogan()

	/**
	 * The header parts: the app name 17px bold, the organisation 12px subtle, the bell square and
	 * in the text colour, the user's name weight 500 and the avatar's initials on the active tint.
	 *
	 * @return void
	 * @spec openspec/specs/frankendesk-token-set/spec.md#scenario-the-header-parts-follow-the-board
	 */
	public function testTheHeaderPartsDeclareTheBoardValues(): void {
		$name = $this->block(selectorPattern: '#header \.cn-brand-bar__name');
		$this->assertStringContainsString(needle: 'font-size: 17px', haystack: $name);
		$this->assertStringContainsString(needle: 'font-weight: 700', haystack: $name);

		$caption = $this->block(selectorPattern: '#header \.cn-brand-bar__caption');
		$this->assertStringContainsString(needle: 'font-size: 12px', haystack: $caption);
		$this->assertStringContainsString(needle: 'color: var(--frankendesk-workplace-subtle)', haystack: $caption);

		$sheet = $this->sheet();
		$this->assertStringContainsString(needle: '--thematiq-bell-radius: 0;', haystack: $sheet);
		$this->assertStringContainsString(needle: '--thematiq-bell-ink: var(--frankendesk-workplace-text);', haystack: $sheet);

		$this->assertStringContainsString(needle: 'font-weight: 500', haystack: $this->block(selectorPattern: '#header \.thematiq-user-chip__name'));
		$avatar = $this->block(selectorPattern: '#header \.thematiq-user-chip__avatar');
		$this->assertStringContainsString(needle: 'background-color: var(--frankendesk-workplace-soft)', haystack: $avatar);
		$this->assertStringContainsString(needle: 'color: var(--frankendesk-workplace-link)', haystack: $avatar);
	}//end testTheHeaderPartsDeclareTheBoardValues()
}//end class
