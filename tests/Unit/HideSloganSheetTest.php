<?php

/**
 * Unit tests for css/hide-slogan.css: it hides only the login page's slogan footer, so the Theming
 * administration page, which holds the slogan, keeps showing it.
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V.
 *
 * @spec openspec/specs/platform-properties/spec.md#scenario-the-slogan-is-hidden
 */

declare(strict_types=1);

namespace OCA\Thematiq\Tests\Unit;

use PHPUnit\Framework\TestCase;

/**
 * The sheet is read as text: the test lists its selectors and its declarations.
 */
class HideSloganSheetTest extends TestCase {

	/**
	 * The sheet with comments removed and whitespace folded to single spaces.
	 *
	 * @return string The sheet.
	 */
	private function sheet(): string {
		$path = __DIR__ . '/../../css/hide-slogan.css';
		$this->assertFileExists(filename: $path);

		$css = (string)preg_replace('#/\*.*?\*/#s', '', (string)file_get_contents($path));

		return trim((string)preg_replace('/\s+/', ' ', $css));
	}//end sheet()

	/**
	 * Every selector the sheet hides is the login page's footer, never an element of an administration page.
	 *
	 * @return void
	 * @spec openspec/specs/platform-properties/spec.md#scenario-the-slogan-is-hidden
	 */
	public function testOnlyTheLoginFooterIsHidden(): void {
		$matched = preg_match_all('/([^{}]+) \{([^}]*)\}/', $this->sheet(), $rules, PREG_SET_ORDER);
		$this->assertGreaterThan(minimum: 0, actual: $matched);

		foreach ($rules as $rule) {
			foreach (explode(',', $rule[1]) as $selector) {
				$this->assertStringEndsWith(
					suffix: 'footer.guest-box',
					string: trim($selector),
					message: 'a rule that hides something other than the guest footer'
				);
			}

			$this->assertStringContainsString(needle: 'display: none !important;', haystack: $rule[2]);
		}
	}//end testOnlyTheLoginFooterIsHidden()
}//end class
