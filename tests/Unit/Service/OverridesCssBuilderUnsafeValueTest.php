<?php

/**
 * OverridesCssBuilder: a value that could close the declaration is never written.
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V.
 *
 * @spec openspec/specs/custom-css-overrides/spec.md
 */

declare(strict_types=1);

namespace OCA\Thematiq\Tests\Unit\Service;

use OCA\Thematiq\Service\OverridesCssBuilder;
use OCA\Thematiq\Service\TokenRegistry;
use PHPUnit\Framework\Attributes\CoversClass;
use PHPUnit\Framework\Attributes\UsesClass;
use PHPUnit\Framework\TestCase;

/**
 * Braces, semicolons and comment markers drop the declaration; its neighbours stay.
 */
#[CoversClass(OverridesCssBuilder::class)]
#[UsesClass(TokenRegistry::class)]
final class OverridesCssBuilderUnsafeValueTest extends TestCase {

	/**
	 * Each unsafe value is skipped, the safe one is written.
	 *
	 * @return void
	 */
	public function testAnUnsafeValueIsSkipped(): void {
		$lines = OverridesCssBuilder::declarationLines(
			tokens: [
				'--nldesign-color-primary' => 'red; } body { display: none',
				'--nldesign-color-text' => '#111111',
				'--nldesign-color-background' => '#fff /* x */',
				'--nldesign-color-primary-text' => '{',
			],
			important: false
		);

		$this->assertCount(expectedCount: 1, haystack: $lines);
		$this->assertStringContainsString(needle: '--nldesign-color-text: #111111;', haystack: implode("\n", $lines));
		$this->assertStringNotContainsString(needle: 'display', haystack: implode("\n", $lines));
	}//end testAnUnsafeValueIsSkipped()
}//end class
