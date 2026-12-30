<?php

/**
 * Unit tests for OwnTokenCss.
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V.
 *
 * @spec openspec/specs/own-tokens/spec.md#requirement-own-tokens-are-served-in-both-themes
 */

declare(strict_types=1);

namespace OCA\Thematiq\Tests\Unit\Service;

use OCA\Thematiq\Service\OwnTokenCss;
use PHPUnit\Framework\TestCase;

/**
 * Own tokens are written as `:root` lines, a deprecated one under its notice, and dark values on their own.
 *
 * @covers \OCA\Thematiq\Service\OwnTokenCss
 */
class OwnTokenCssTest extends TestCase {

	/**
	 * With nothing configured both scopes are empty.
	 *
	 * @return void
	 */
	public function testNothingConfiguredWritesNoLines(): void {
		$css = new OwnTokenCss();

		$this->assertSame(expected: [], actual: $css->lightLines());
		$this->assertSame(expected: [], actual: $css->darkLines());
	}//end testNothingConfiguredWritesNoLines()

	/**
	 * Light values are written in order, each as an indented declaration.
	 *
	 * @return void
	 */
	public function testLightValuesAreWrittenAsDeclarations(): void {
		$css = new OwnTokenCss(light: ['--thematiq-a' => '#ffffff', '--thematiq-b' => '4px']);

		$this->assertSame(
			expected: ['  --thematiq-a: #ffffff;', '  --thematiq-b: 4px;'],
			actual: $css->lightLines()
		);
	}//end testLightValuesAreWrittenAsDeclarations()

	/**
	 * A deprecated token gets its notice above it, with comment delimiters taken out of the notice.
	 *
	 * @return void
	 */
	public function testADeprecatedTokenIsPrecededByItsNotice(): void {
		$css = new OwnTokenCss(
			light: ['--thematiq-old' => '#000000', '--thematiq-new' => '#111111'],
			comments: ['--thematiq-old' => 'Deprecated: use --thematiq-new */ body { x: y } /*']
		);

		$this->assertSame(
			expected: [
				'  /* Deprecated: use --thematiq-new  body { x: y }  */',
				'  --thematiq-old: #000000;',
				'  --thematiq-new: #111111;',
			],
			actual: $css->lightLines()
		);
	}//end testADeprecatedTokenIsPrecededByItsNotice()

	/**
	 * A value that could break out of its declaration is dropped, and its notice with it.
	 *
	 * @return void
	 */
	public function testAnUnsafeValueIsDroppedWithItsNotice(): void {
		$css = new OwnTokenCss(
			light: ['--thematiq-bad' => 'red; } body { x', '--thematiq-ok' => '#222222'],
			comments: ['--thematiq-bad' => 'Deprecated']
		);

		$this->assertSame(expected: ['  --thematiq-ok: #222222;'], actual: $css->lightLines());
	}//end testAnUnsafeValueIsDroppedWithItsNotice()

	/**
	 * Dark values are written on their own, without the light values or any notice.
	 *
	 * @return void
	 */
	public function testDarkValuesAreWrittenOnTheirOwn(): void {
		$css = new OwnTokenCss(
			light: ['--thematiq-a' => '#ffffff'],
			dark: ['--thematiq-a' => '#000000'],
			comments: ['--thematiq-a' => 'Deprecated']
		);

		$this->assertSame(expected: ['  --thematiq-a: #000000;'], actual: $css->darkLines());
	}//end testDarkValuesAreWrittenOnTheirOwn()
}//end class
