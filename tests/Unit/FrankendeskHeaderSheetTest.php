<?php

/**
 * Unit tests for the header rules of css/token-overrides/frankendesk.css: the bar's start padding, the pinned
 * apps and the search field the frankendesk-token-set spec fixes for board Header.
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
class FrankendeskHeaderSheetTest extends TestCase {

	/**
	 * The sheet's text with every run of whitespace folded to one space.
	 *
	 * @return string The stylesheet.
	 */
	private function sheet(): string {
		$path = __DIR__ . '/../../css/token-overrides/frankendesk.css';
		$this->assertFileExists(filename: $path);

		return (string)preg_replace('/\s+/', ' ', (string)file_get_contents($path));
	}//end sheet()

	/**
	 * The declaration block of the rule whose selector ends with the given text.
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
	 * The bar pads its start 24px, important, in the media rule that opens above 512px.
	 *
	 * @return void
	 * @spec openspec/specs/frankendesk-token-set/spec.md#scenario-the-bar-pads-24px-at-its-start
	 * @spec openspec/specs/frankendesk-token-set/spec.md#scenario-the-bars-start-and-the-pins
	 */
	public function testTheBarStartsTwentyFourPixelsInOnWideScreens(): void {
		$this->assertMatchesRegularExpression(
			pattern: '/@media \(min-width: 513px\) \{ :root body:not\(#body-login\) #header \{ padding-inline-start: 24px !important; \} \}/',
			string: $this->sheet()
		);
	}//end testTheBarStartsTwentyFourPixelsInOnWideScreens()

	/**
	 * Every pin rule carries the high-specificity header selector, so the later header sheet cannot win.
	 *
	 * @return void
	 */
	public function testEveryPinRuleOutranksTheHairlineSheet(): void {
		$sheet = $this->sheet();
		$pins  = preg_match_all('/(#header:not\(#x\) \.thematiq-app-pins__pin\[data-thematiq-pin\][^{]*) \{/', $sheet, $found);
		$this->assertSame(expected: 3, actual: $pins);
		$this->assertStringContainsString(needle: ':not([aria-current=\'page\'])', haystack: $found[1][1]);
		$this->assertStringContainsString(needle: '[aria-current=\'page\']', haystack: $found[1][2]);
		$bare = preg_match('/[^)] \.thematiq-app-pins__pin\[data-thematiq-pin\][^{]* \{/', $sheet);
		$this->assertSame(expected: 0, actual: $bare, message: 'A pin rule lacks the #header:not(#x) selector.');
	}//end testEveryPinRuleOutranksTheHairlineSheet()

	/**
	 * The search field is the board's grey field: filled, no box, a 2px underline, 40px; the square corners come from --thematiq-search-square.
	 *
	 * @return void
	 * @spec openspec/specs/frankendesk-token-set/spec.md#scenario-the-search-field
	 */
	public function testTheSearchFieldIsTheBoardField(): void {
		$block = $this->block(selectorTail: '#header:not(#x) :is(.unified-search-input__button, .unified-search-input__field)');

		$this->assertStringContainsString(needle: 'background-color: var(--frankendesk-workplace-field) !important;', haystack: $block);
		$this->assertStringContainsString(needle: 'border-bottom: 2px solid var(--frankendesk-workplace-field-edge) !important;', haystack: $block);
		$this->assertStringContainsString(needle: 'border: 0 !important;', haystack: $block);
		$this->assertStringContainsString(needle: 'height: 40px !important;', haystack: $block);
	}//end testTheSearchFieldIsTheBoardField()

	/**
	 * The search menu is at most 394px wide, under a selector that outranks the hairline sheet.
	 *
	 * @return void
	 */
	public function testTheSearchMenuIsAtMostBoardWidth(): void {
		$block = $this->block(selectorTail: '#header:not(#x):not(#y) .unified-search-menu');

		$this->assertStringContainsString(needle: 'max-width: 394px;', haystack: $block);
	}//end testTheSearchMenuIsAtMostBoardWidth()

	/**
	 * An app tile is a centred column with 14px 10px 12px inside, a 1px hairline and square corners.
	 *
	 * @return void
	 */
	public function testAnAppTileIsAHairlineSquareColumn(): void {
		$block = $this->block(selectorTail: '.app-menu__grid[data-thematiq-app-menu] > a.app-item');

		// The shape is token values: css/app-menu.css draws the stacked tile from them.
		$this->assertStringContainsString(needle: '--thematiq-app-menu-tile-direction: column;', haystack: $block);
		$this->assertStringContainsString(needle: '--thematiq-app-menu-tile-padding: 14px 10px 12px;', haystack: $block);
		$this->assertStringContainsString(needle: 'border: 1px solid var(--frankendesk-workplace-line);', haystack: $block);
		$this->assertStringContainsString(needle: '--thematiq-app-menu-tile-radius: 0;', haystack: $block);
	}//end testAnAppTileIsAHairlineSquareColumn()

	/**
	 * The icon ground is a 44px square and the tiles sit 8px apart in a 760px square panel.
	 *
	 * @return void
	 */
	public function testTheIconGroundIsFortyFourSquareInASquarePanel(): void {
		$ground = $this->block(selectorTail: '> a.app-item .app-item__circle');
		$this->assertStringContainsString(needle: 'width: 44px;', haystack: $ground);
		$this->assertStringContainsString(needle: 'height: 44px;', haystack: $ground);
		$this->assertStringContainsString(needle: 'border-radius: 0;', haystack: $ground);

		$this->assertStringContainsString(needle: 'gap: 8px;', haystack: $this->block(selectorTail: '.app-menu__grid[data-thematiq-app-menu]'));

		$panel = $this->block(selectorTail: ':root body:not(#body-login) .app-menu__popover-base');
		$this->assertStringContainsString(needle: '--thematiq-app-menu-width: 760px;', haystack: $panel);
		$this->assertStringContainsString(needle: '--thematiq-app-menu-radius: 0;', haystack: $panel);
	}//end testTheIconGroundIsFortyFourSquareInASquarePanel()
}//end class
