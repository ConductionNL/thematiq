<?php

/**
 * Unit tests for OwnTokenCss, the light and dark lines of the administrator's own tokens
 * and the deprecation notice written above each deprecated one.
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V.
 *
 * @spec openspec/specs/token-deprecations/spec.md#requirement-the-served-stylesheet-names-each-deprecated-own-token
 */

declare(strict_types=1);

namespace OCA\Thematiq\Tests\Unit\Service;

use OCA\Thematiq\Service\OwnTokenCss;
use PHPUnit\Framework\TestCase;

/**
 * Light lines carry the notice of a deprecated token; dark lines never do; unsafe values are dropped.
 */
class OwnTokenCssTest extends TestCase {

	/**
	 * Without any tokens both scopes are empty.
	 *
	 * @return void
	 */
	public function testNoTokensGiveNoLines(): void {
		$css = new OwnTokenCss();

		$this->assertSame(expected: [], actual: $css->lightLines());
		$this->assertSame(expected: [], actual: $css->darkLines());
	}

	/**
	 * A token without a notice is one plain declaration line.
	 *
	 * @return void
	 */
	public function testALightTokenWithoutNoticeIsOneDeclaration(): void {
		$css = new OwnTokenCss(light: ['--own-gap' => '8px']);

		$this->assertSame(expected: ['  --own-gap: 8px;'], actual: $css->lightLines());
	}

	/**
	 * A deprecated token is preceded by its notice, and only that token is.
	 *
	 * @return void
	 */
	public function testADeprecatedLightTokenIsPrecededByItsNotice(): void {
		$css = new OwnTokenCss(
			light: ['--own-old' => '1px', '--own-new' => '2px'],
			comments: ['--own-old' => 'Deprecated: use --own-new.']
		);

		$this->assertSame(
			expected: ['  /* Deprecated: use --own-new. */', '  --own-old: 1px;', '  --own-new: 2px;'],
			actual: $css->lightLines()
		);
	}

	/**
	 * A notice cannot close its own comment, so it cannot inject CSS.
	 *
	 * @return void
	 */
	public function testANoticeCannotBreakOutOfItsComment(): void {
		$css = new OwnTokenCss(
			light: ['--own-old' => '1px'],
			comments: ['--own-old' => 'x */ body { display: none } /* y']
		);

		$lines = $css->lightLines();

		$this->assertSame(expected: '  /* x  body { display: none }  y */', actual: $lines[0]);
		$this->assertSame(expected: 1, actual: substr_count(haystack: $lines[0], needle: '*/'));
	}

	/**
	 * A token whose value is refused as unsafe writes no declaration and no notice.
	 *
	 * @return void
	 */
	public function testAnUnsafeValueWritesNeitherDeclarationNorNotice(): void {
		$css = new OwnTokenCss(
			light: ['--own-bad' => '1px; } body { color: red', '--own-ok' => '3px'],
			comments: ['--own-bad' => 'Deprecated.']
		);

		$this->assertSame(expected: ['  --own-ok: 3px;'], actual: $css->lightLines());
	}

	/**
	 * The dark scope writes the dark values, with no notice even for a deprecated token.
	 *
	 * @return void
	 */
	public function testDarkLinesCarryTheDarkValuesWithoutNotices(): void {
		$css = new OwnTokenCss(
			light: ['--own-old' => '1px'],
			dark: ['--own-old' => '9px'],
			comments: ['--own-old' => 'Deprecated.']
		);

		$this->assertSame(expected: ['  --own-old: 9px;'], actual: $css->darkLines());
	}
}
