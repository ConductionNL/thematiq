<?php

/**
 * Unit tests for the greeting band figure rules of css/token-overrides/frankendesk.css: the figure value's size and
 * line, and the warning colour a figure takes from the set.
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
 * The sheet and the set's token file are read as text: each test finds the rule a scenario names and asserts the
 * declaration.
 */
class FrankendeskGreetingFigureSheetTest extends TestCase {

	/**
	 * A file of the app with every run of whitespace folded to one space.
	 *
	 * @param string $relativePath Path from the app root.
	 *
	 * @return string The file's text.
	 */
	private function file(string $relativePath): string {
		$path = __DIR__ . '/../../' . $relativePath;
		$this->assertFileExists(filename: $path);

		return (string)preg_replace('/\s+/', ' ', (string)file_get_contents($path));
	}//end file()

	/**
	 * The declaration block of the rule whose selector ends with the given text.
	 *
	 * @param string $selectorTail Literal end of the selector.
	 *
	 * @return string The text between the rule's braces.
	 */
	private function block(string $selectorTail): string {
		$sheet   = $this->file(relativePath: 'css/token-overrides/frankendesk.css');
		$matched = preg_match('/' . preg_quote($selectorTail, '/') . ' \{([^}]*)\}/', $sheet, $found);
		$this->assertSame(expected: 1, actual: $matched, message: 'No rule ends its selector with ' . $selectorTail);

		return $found[1];
	}//end block()

	/**
	 * The set's warning colour is the board's orange #b34000.
	 *
	 * @return void
	 */
	public function testTheSetsWarningColourIsTheBoardsOrange(): void {
		$this->assertMatchesRegularExpression(
			pattern: '/--nldesign-color-warning: #b34000;/',
			string: $this->file(relativePath: 'css/tokens/frankendesk.css')
		);
	}//end testTheSetsWarningColourIsTheBoardsOrange()

	/**
	 * A figure on the greeting band that asks for the warning colour reads the set's warning, not Nextcloud's element warning.
	 *
	 * @return void
	 * @spec openspec/specs/frankendesk-token-set/spec.md#scenario-a-warning-figure-on-the-greeting-band
	 */
	public function testAWarningFigureOnTheGreetingBandReadsTheSetsWarningColour(): void {
		$block = $this->block(selectorTail: '#app-content-vue .lp-title-widget__figures .cn-header-widget__figure');
		$this->assertStringContainsString(needle: '--color-element-warning: var(--nldesign-color-warning);', haystack: $block);
	}//end testAWarningFigureOnTheGreetingBandReadsTheSetsWarningColour()

	/**
	 * A warning-tone figure tile takes the set's warning colour for its accent.
	 *
	 * @return void
	 */
	public function testAWarningToneTileTakesTheSetsWarningColourAsItsAccent(): void {
		$block = $this->block(selectorTail: '#app-content-vue .lp-title-widget__figures .cn-kpi-card--warning');
		$this->assertStringContainsString(needle: '--cn-kpi-accent: var(--nldesign-color-warning);', haystack: $block);
	}//end testAWarningToneTileTakesTheSetsWarningColourAsItsAccent()

	/**
	 * The figure value is 26px on a 1.25 line, which is 32.5px.
	 *
	 * @return void
	 * @spec openspec/specs/frankendesk-token-set/spec.md#scenario-the-team-leads-deadline-figure
	 */
	public function testTheFigureValueIsTwentySixPixelsOnAOneTwentyFiveLine(): void {
		$block = $this->block(selectorTail: '#app-content-vue .lp-title-widget__figures');
		$this->assertStringContainsString(needle: '--cn-header-figure-value-size: 26px;', haystack: $block);
		$this->assertStringContainsString(needle: '--cn-header-figure-value-line-height: 1.25;', haystack: $block);
	}//end testTheFigureValueIsTwentySixPixelsOnAOneTwentyFiveLine()
}//end class
