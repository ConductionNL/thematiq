<?php

/**
 * Unit tests for the logo box and the guest-page card radius in css/workplace-login.css.
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V.
 *
 * @spec openspec/specs/workplace-layout/spec.md#scenario-a-wordmark-above-the-card
 */

declare(strict_types=1);

namespace OCA\Thematiq\Tests\Unit;

use PHPUnit\Framework\TestCase;

/**
 * The sheet is read as text: the test finds a rule by its exact selector and reads its declarations.
 */
class LoginLogoAndCardRadiusSheetTest extends TestCase {

	/**
	 * The declarations of every rule that names the given selector.
	 *
	 * @param string $selector The selector, whitespace folded to single spaces.
	 *
	 * @return string The rule's declarations, whitespace folded to single spaces.
	 */
	private function declarations(string $selector): string {
		$path = __DIR__ . '/../../css/workplace-login.css';
		$this->assertFileExists(filename: $path);

		$css = (string)preg_replace('#/\*.*?\*/#s', '', (string)file_get_contents($path));
		$css = trim((string)preg_replace('/\s+/', ' ', $css));
		$css = str_replace(search: ['( ', ' )'], replace: ['(', ')'], subject: $css);

		$found = '';
		foreach (explode('}', $css) as $block) {
			$parts = explode('{', $block, 2);
			if (count($parts) !== 2) {
				continue;
			}

			foreach (explode(',', $parts[0]) as $candidate) {
				if (trim($candidate) === $selector) {
					$found .= ' ' . trim($parts[1]);
				}
			}
		}

		$this->assertNotSame(expected: '', actual: $found, message: 'no rule with the selector ' . $selector);

		return $found;
	}//end declarations()

	/**
	 * The logo is as wide as the min() of the set's width and the viewport, never a percentage, and drawn with contain.
	 * @spec openspec/specs/workplace-layout/spec.md#scenario-a-wordmark-above-the-card
	 *
	 * @return void
	 */
	public function testTheLogoBoxIsSizedByMinAndDrawnWithContain(): void {
		$logo = $this->declarations(selector: 'body#body-login #header.header-guest .logo');

		$this->assertStringContainsString(
			needle: 'width: min(var(--thematiq-login-logo-width, 320px), calc(100vw - 32px)) !important;',
			haystack: $logo
		);
		$this->assertStringContainsString(needle: 'max-width: none !important;', haystack: $logo);
		$this->assertStringContainsString(needle: 'height: 56px !important;', haystack: $logo);
		$this->assertStringContainsString(needle: 'background-size: contain !important;', haystack: $logo);
		$this->assertStringContainsString(needle: 'background-position: center !important;', haystack: $logo);
		$this->assertDoesNotMatchRegularExpression(pattern: '/(^| )width: \d+%/', string: $logo);
	}//end testTheLogoBoxIsSizedByMinAndDrawnWithContain()

	/**
	 * The guest header stretches across the guest column, so the logo in it has a width to centre in.
	 * @spec openspec/specs/workplace-layout/spec.md#scenario-a-wordmark-above-the-card
	 *
	 * @return void
	 */
	public function testTheGuestHeaderStretches(): void {
		$header = $this->declarations(selector: 'body#body-login #header.header-guest');

		$this->assertStringContainsString(needle: 'align-self: stretch !important;', haystack: $header);
		$this->assertStringContainsString(needle: 'width: 100% !important;', haystack: $header);
	}//end testTheGuestHeaderStretches()

	/**
	 * A guest page's card reads the login card radius token and falls back to the large container radius.
	 * @spec openspec/specs/workplace-layout/spec.md#scenario-a-set-pins-its-login-card-radius
	 *
	 * @return void
	 */
	public function testAGuestPagesCardReadsTheLoginCardRadius(): void {
		$card = $this->declarations(selector: 'body#body-login .guest-content .body-login-container');

		$this->assertStringContainsString(
			needle: 'border-radius: var(--nldesign-component-login-box-border-radius, var(--border-radius-container-large)) !important;',
			haystack: $card
		);
	}//end testAGuestPagesCardReadsTheLoginCardRadius()
}//end class
