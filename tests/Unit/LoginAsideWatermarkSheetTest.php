<?php

/**
 * Unit tests for the login aside's watermark rule in css/workplace-login.css: the mark a set names for the panel,
 * drawn centred in a 520px square at the set's watermark opacity.
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V.
 *
 * @spec openspec/specs/workplace-layout/spec.md
 */

declare(strict_types=1);

namespace OCA\Thematiq\Tests\Unit;

use PHPUnit\Framework\TestCase;

/**
 * The sheet is read as text: the test finds the watermark rule and asserts its declarations.
 */
class LoginAsideWatermarkSheetTest extends TestCase {

	/**
	 * The declaration block of the aside's watermark rule, whitespace folded to single spaces.
	 *
	 * @return string The text between the rule's braces.
	 */
	private function watermarkBlock(): string {
		$path = __DIR__ . '/../../css/workplace-login.css';
		$this->assertFileExists(filename: $path);

		$sheet   = (string)preg_replace('/\s+/', ' ', (string)file_get_contents($path));
		$matched = preg_match('/\.thematiq-login-aside::after \{([^}]*)\}/', $sheet, $found);
		$this->assertSame(expected: 1, actual: $matched, message: 'No rule draws the aside watermark.');

		return $found[1];
	}//end watermarkBlock()

	/**
	 * A set that names a mark for the panel gets it as the watermark image, after the set's own shipped emblem.
	 * @spec openspec/specs/workplace-layout/spec.md#scenario-the-theming-logo-as-the-watermark
	 *
	 * @return void
	 */
	public function testTheNamedMarkIsTheWatermarkImage(): void {
		$this->assertStringContainsString(
			needle: 'background-image: var( --nldesign-login-watermark-image, var(--thematiq-login-aside-watermark, none) );',
			haystack: $this->watermarkBlock()
		);
	}//end testTheNamedMarkIsTheWatermarkImage()

	/**
	 * The mark is drawn once, centred and contained, in a 520px square.
	 *
	 * @return void
	 */
	public function testTheMarkIsCentredInAFiveHundredTwentyPixelSquare(): void {
		$block = $this->watermarkBlock();

		$this->assertStringContainsString(needle: 'width: 520px;', haystack: $block);
		$this->assertStringContainsString(needle: 'height: 520px;', haystack: $block);
		$this->assertStringContainsString(needle: 'background-repeat: no-repeat;', haystack: $block);
		$this->assertStringContainsString(needle: 'background-position: center;', haystack: $block);
		$this->assertStringContainsString(needle: 'background-size: contain;', haystack: $block);
	}//end testTheMarkIsCentredInAFiveHundredTwentyPixelSquare()

	/**
	 * The set's watermark opacity applies, and a set that names none gets 0.06.
	 *
	 * @return void
	 */
	public function testTheSetsWatermarkOpacityApplies(): void {
		$this->assertStringContainsString(
			needle: 'opacity: var(--nldesign-login-watermark-opacity, 0.06);',
			haystack: $this->watermarkBlock()
		);
	}//end testTheSetsWatermarkOpacityApplies()
}//end class
