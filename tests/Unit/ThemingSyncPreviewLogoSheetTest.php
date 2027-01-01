<?php

/**
 * Unit tests for the preview logo rule of the theming-sync dialog in css/admin.css: a logo with a large intrinsic
 * size stays inside its preview box with its aspect kept.
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V.
 *
 * @spec openspec/specs/theming-sync-dialog/spec.md
 */

declare(strict_types=1);

namespace OCA\Thematiq\Tests\Unit;

use PHPUnit\Framework\TestCase;

/**
 * The sheet is read as text: the test finds the preview logo rule and asserts its declarations.
 */
class ThemingSyncPreviewLogoSheetTest extends TestCase {

	/**
	 * The declaration block of the preview logo rule, whitespace folded to single spaces.
	 *
	 * @return string The text between the rule's braces.
	 */
	private function previewLogoBlock(): string {
		$path = __DIR__ . '/../../css/admin.css';
		$this->assertFileExists(filename: $path);

		$sheet   = (string)preg_replace('/\s+/', ' ', (string)file_get_contents($path));
		$matched = preg_match('/\.nldesign-dialog-preview-logo \{([^}]*)\}/', $sheet, $found);
		$this->assertSame(expected: 1, actual: $matched, message: 'No rule fits the preview logo.');

		return $found[1];
	}//end previewLogoBlock()

	/**
	 * A wide wordmark is no wider than 70% of its box and no taller than 56px.
	 *
	 * @return void
	 */
	public function testAWideWordmarkIsCappedInWidthAndHeight(): void {
		$block = $this->previewLogoBlock();

		$this->assertStringContainsString(needle: 'max-width: 70%;', haystack: $block);
		$this->assertStringContainsString(needle: 'max-height: 56px;', haystack: $block);
	}//end testAWideWordmarkIsCappedInWidthAndHeight()

	/**
	 * The logo keeps its aspect ratio: width and height follow the image and it is contained, never stretched.
	 *
	 * @return void
	 */
	public function testTheLogoKeepsItsAspectRatio(): void {
		$block = $this->previewLogoBlock();

		$this->assertStringContainsString(needle: 'width: auto;', haystack: $block);
		$this->assertStringContainsString(needle: 'height: auto;', haystack: $block);
		$this->assertStringContainsString(needle: 'object-fit: contain;', haystack: $block);
	}//end testTheLogoKeepsItsAspectRatio()
}//end class
