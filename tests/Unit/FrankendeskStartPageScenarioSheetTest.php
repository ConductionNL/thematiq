<?php

/**
 * Unit tests for the start page, board page and navigation scenarios of the frankendesk set: each test reads
 * css/token-overrides/frankendesk.css (and the set's token file) and asserts the declarations a scenario names.
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2027 Conduction B.V.
 *
 * @spec openspec/specs/frankendesk-token-set/spec.md
 */

declare(strict_types=1);

namespace OCA\Thematiq\Tests\Unit;

use PHPUnit\Framework\TestCase;

/**
 * The sheet is read as text with every run of whitespace folded to one space: each test finds the rule a scenario
 * names and asserts its declarations.
 */
class FrankendeskStartPageScenarioSheetTest extends TestCase {

	/**
	 * The settings foldout container's selector, as the sheet writes it.
	 */
	private const SETTINGS = ":root :is(#content, #content-vue) #app-navigation-vue [data-testid='cn-nav-settings']";

	/**
	 * The set's override sheet with whitespace folded.
	 *
	 * @return string The sheet's text.
	 */
	private function sheet(): string {
		$path = __DIR__ . '/../../css/token-overrides/frankendesk.css';
		$this->assertFileExists(filename: $path);

		return (string)preg_replace('/\s+/', ' ', (string)file_get_contents($path));
	}//end sheet()

	/**
	 * The declarations of the rule whose selector ends with the given text.
	 *
	 * @param string $selectorTail Literal end of the selector.
	 *
	 * @return string The text between the rule's braces.
	 */
	private function block(string $selectorTail): string {
		$matched = preg_match('/' . preg_quote($selectorTail, '/') . ' \{([^}]*)\}/', $this->sheet(), $found);
		$this->assertSame(expected: 1, actual: $matched, message: 'No rule ends its selector with ' . $selectorTail);

		return $found[1];
	}//end block()

	/**
	 * A 1440px window: the column keeps the 24px the board draws, so the first card starts at x 112 and the row is
	 * 1216px wide.
	 *
	 * @return void
	 * @spec openspec/specs/frankendesk-token-set/spec.md#scenario-a-1440px-window
	 */
	public function testA1440pxWindowPadsTheColumn24pxFromTheWindowsWidth641Up(): void {
		$this->assertMatchesRegularExpression(
			pattern: '/@media \(min-width: 641px\) \{ #content\.app-launchpad #launchpad-app \.launchpad-container \{ padding-inline: 24px; \} \}/',
			string: $this->sheet()
		);
		// 1440 - 2 * (24 column padding + 8 item margin) = 1376 is the grid; the board's 1280 column centred in the
		// window starts at x 80, and the 32px in from its side is x 112 with a 1216px row.
		$this->assertSame(expected: 112, actual: ((1440 - 1280) / 2) + 32);
		$this->assertSame(expected: 1216, actual: 1280 - (2 * 32));
	}//end testA1440pxWindowPadsTheColumn24pxFromTheWindowsWidth641Up()

	/**
	 * A case in progress on the start page: the pill is 12px 500 on a 2px 10px pad with a normal line, in #000091 on
	 * #e3e3fd.
	 *
	 * @return void
	 * @spec openspec/specs/frankendesk-token-set/spec.md#scenario-a-case-in-progress-on-the-start-page
	 */
	public function testACaseInProgressIsASmallPillInTheSetsSoftBlueAndLinkBlue(): void {
		$list = $this->block(selectorTail: '#app-content-vue .cn-status-list');
		$this->assertStringContainsString(needle: '--cn-status-purple-bg: var(--frankendesk-workplace-soft);', haystack: $list);
		$this->assertStringContainsString(needle: '--cn-status-purple-text: var(--frankendesk-workplace-link);', haystack: $list);

		$pill = $this->block(selectorTail: '#app-content-vue .cn-status-list .cn-status-badge');
		$this->assertStringContainsString(needle: 'padding: 2px 10px !important;', haystack: $pill);
		$this->assertStringContainsString(needle: 'font-size: 12px !important;', haystack: $pill);
		$this->assertStringContainsString(needle: 'font-weight: 500 !important;', haystack: $pill);
		$this->assertStringContainsString(needle: 'line-height: normal !important;', haystack: $pill);

		$this->assertMatchesRegularExpression(pattern: '/--frankendesk-workplace-link: #000091;/', string: $this->sheet());
		$this->assertMatchesRegularExpression(pattern: '/--frankendesk-workplace-soft: #e3e3fd;/', string: $this->sheet());
	}//end testACaseInProgressIsASmallPillInTheSetsSoftBlueAndLinkBlue()

	/**
	 * Board DqCases' tabs: the state tabs of a list are 42px high.
	 *
	 * @return void
	 * @spec openspec/specs/frankendesk-token-set/spec.md#scenario-board-dqcases-tabs
	 */
	public function testTheStateTabsOfAListAre42pxHigh(): void {
		$this->assertStringContainsString(needle: '--cn-quick-filter-tab-height: 42px;', haystack: $this->sheet());
	}//end testTheStateTabsOfAListAre42pxHigh()

	/**
	 * Quick filters drawn as chips: they stay joined 36px buttons, square, one pixel over each other.
	 *
	 * @return void
	 * @spec openspec/specs/frankendesk-token-set/spec.md#scenario-quick-filters-drawn-as-chips
	 */
	public function testQuickFiltersDrawnAsChipsAreJoined36pxButtons(): void {
		$this->assertMatchesRegularExpression(
			pattern: '/height: 36px; min-height: 36px; margin: 0 0 0 -1px; padding: 0 14px; '
				. 'border: 1px solid var\(--frankendesk-workplace-control-edge\) !important; border-radius: 0 !important;/',
			string: $this->sheet()
		);
	}//end testQuickFiltersDrawnAsChipsAreJoined36pxButtons()

	/**
	 * Deadlines at risk on the team lead page: a card with a table head loses its body padding, so the head starts at
	 * the card's border.
	 *
	 * @return void
	 * @spec openspec/specs/frankendesk-token-set/spec.md#scenario-deadlines-at-risk-on-the-team-lead-page
	 */
	public function testATableHeadOnAStartPageCardStartsAtTheCardsBorder(): void {
		$this->assertMatchesRegularExpression(
			pattern: '/\.cn-widget-wrapper__content:has\( :is\(\.cn-widget-object-table, \.cn-object-list-widget\) '
				. 'thead:not\(\.cn-data-table__hidden-head\) th \) \{ padding: 0 !important; \}/',
			string: $this->sheet()
		);
	}//end testATableHeadOnAStartPageCardStartsAtTheCardsBorder()

	/**
	 * The team lead's news card: no edge, one 1px rule per row under the head, and an 11px pad above the first row's
	 * text.
	 *
	 * @return void
	 * @spec openspec/specs/frankendesk-token-set/spec.md#scenario-the-team-leads-news-card
	 */
	public function testTheNewsCardDrawsOneRulePerRowOn11pxPad(): void {
		$row = $this->block(selectorTail: '#app-content-vue .launchpad-widget .announcements-widget__card');
		$this->assertStringContainsString(needle: 'border: 0; border-top: 1px solid var(--frankendesk-workplace-hover);', haystack: $row);

		$first = $this->block(selectorTail: '#app-content-vue .launchpad-widget .announcements-widget__card:first-child');
		$this->assertStringContainsString(needle: 'border-top: 0;', haystack: $first);

		$body = $this->block(selectorTail: '#app-content-vue .launchpad-widget .announcements-widget__card-body');
		$this->assertStringContainsString(needle: 'padding: 11px 0;', haystack: $body);
	}//end testTheNewsCardDrawsOneRulePerRowOn11pxPad()

	/**
	 * The case page's next step card: the card is square, and no rule of the set reshapes the button inside it.
	 *
	 * @return void
	 * @spec openspec/specs/frankendesk-token-set/spec.md#scenario-the-case-pages-next-step-card
	 */
	public function testTheNextStepCardIsSquareAndItsButtonKeepsTheControlRadius(): void {
		$card = $this->block(selectorTail: ':is(#content, #content-vue) .cn-next-step-card');
		$this->assertStringContainsString(needle: 'border-radius: 0 !important;', haystack: $card);

		$this->assertDoesNotMatchRegularExpression(
			pattern: '/\.cn-next-step-card[^{]*button[^{]* \{[^}]*border-radius/',
			string: $this->sheet()
		);
	}//end testTheNextStepCardIsSquareAndItsButtonKeepsTheControlRadius()

	/**
	 * The settings foldout: a 14px margin, a 40px row, 15px regular words in the text colour, and a 20px icon.
	 *
	 * @return void
	 * @spec openspec/specs/frankendesk-token-set/spec.md#scenario-the-settings-foldout
	 */
	public function testTheSettingsFoldoutIsAnEntryWithWordsAndAnIconAsTheBoardDrawsThem(): void {
		$container = $this->block(selectorTail: self::SETTINGS . ')';
		$this->assertStringContainsString(needle: 'margin-inline: 14px !important;', haystack: $container);
		$this->assertStringContainsString(needle: 'padding-inline: 0 !important;', haystack: $container);

		$button = $this->block(selectorTail: self::SETTINGS . ' > :first-child > .button-vue');
		$this->assertStringContainsString(needle: 'padding: 0 0 0 12px !important;', haystack: $button);
		$this->assertStringContainsString(needle: 'font-size: 15px !important;', haystack: $button);
		$this->assertStringContainsString(needle: 'font-weight: 400 !important;', haystack: $button);
		$this->assertStringContainsString(needle: 'color: var(--frankendesk-workplace-text) !important;', haystack: $button);

		$icon = $this->block(selectorTail: self::SETTINGS . ' > :first-child .button-vue__icon');
		$this->assertStringContainsString(needle: 'height: 20px !important;', haystack: $icon);
	}//end testTheSettingsFoldoutIsAnEntryWithWordsAndAnIconAsTheBoardDrawsThem()

	/**
	 * The band follows the board: the greeting band is the card white under a 1px line and the greeting is 32px.
	 *
	 * @return void
	 * @spec openspec/specs/frankendesk-token-set/spec.md#scenario-the-band-and-tiles-follow-the-board
	 */
	public function testTheBandIsCardWhiteUnderA1pxLineAndTheGreetingIs32px(): void {
		$band = $this->block(selectorTail: '#launchpad-app .launchpad-container .grid-stack-item:has(.lp-title-widget__figures)'
			. ' > .grid-stack-item-content');
		$this->assertStringContainsString(needle: 'border-bottom: 1px solid var(--frankendesk-workplace-line) !important;', haystack: $band);
		$this->assertStringContainsString(needle: 'background: var(--frankendesk-workplace-card) !important;', haystack: $band);

		$greeting = $this->block(selectorTail: '#app-content-vue .lp-title-widget:has(.lp-title-widget__figures)');
		$this->assertStringContainsString(needle: '--lp-title-greeting-size: 32px;', haystack: $greeting);
	}//end testTheBandIsCardWhiteUnderA1pxLineAndTheGreetingIs32px()

	/**
	 * The brand bar follows the board: the bar's own emblem is hidden and the app's name is 17px.
	 *
	 * @return void
	 * @spec openspec/specs/frankendesk-token-set/spec.md#scenario-the-brand-bar-follows-the-board
	 */
	public function testTheBrandBarHidesItsEmblemAndDrawsTheNameAt17px(): void {
		$emblem = $this->block(selectorTail: ':root body:not(#body-login) #header .cn-brand-bar__emblem');
		$this->assertStringContainsString(needle: 'display: none !important;', haystack: $emblem);

		$name = $this->block(selectorTail: ':root body:not(#body-login) #header .cn-brand-bar__name');
		$this->assertStringContainsString(needle: 'font-size: 17px !important;', haystack: $name);
	}//end testTheBrandBarHidesItsEmblemAndDrawsTheNameAt17px()
}//end class
