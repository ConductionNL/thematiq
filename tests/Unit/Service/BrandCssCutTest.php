<?php

/**
 * Unit tests for cutting one brand out of a multi-brand stylesheet.
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V.
 *
 * @spec openspec/specs/multi-brand-token-sources/spec.md
 */

declare(strict_types=1);

namespace OCA\Thematiq\Tests\Unit\Service;

use OCA\Thematiq\Service\BrandCssCut;
use PHPUnit\Framework\TestCase;

/**
 * A brand's cut is the shared blocks plus its own block; other brands and their variants stay out.
 */
class BrandCssCutTest extends TestCase {

	/**
	 * A parsed sheet with shared rules, two brands and a brand variant.
	 *
	 * @return array<int, array{selector: string, declarations: array<string, string>}>
	 */
	private function blocks(): array {
		return [
			['selector' => ':root', 'declarations' => ['--space-m' => '16px']],
			['selector' => '.acme-theme', 'declarations' => ['--acme-blue' => '#00f', '--acme-red' => '#f00']],
			['selector' => '.other-brand-theme', 'declarations' => ['--other-blue' => '#00a']],
			['selector' => '.acme-theme--dark', 'declarations' => ['--acme-blue' => '#003']],
			['selector' => 'body', 'declarations' => ['font-family' => 'Inter']],
		];
	}//end blocks()

	/**
	 * The cut holds the shared blocks in order, then the brand's own block.
	 *
	 * @return void
	 */
	public function testCutHoldsSharedBlocksThenTheBrand(): void {
		$expected = ":root {\n  --space-m: 16px;\n}\n"
			. "body {\n  font-family: Inter;\n}\n"
			. ".acme-theme {\n  --acme-blue: #00f;\n  --acme-red: #f00;\n}\n";

		$this->assertSame(expected: $expected, actual: (new BrandCssCut())->css(blocks: $this->blocks(), key: 'acme'));
	}//end testCutHoldsSharedBlocksThenTheBrand()

	/**
	 * A brand whose key has a hyphen is found by its whole key.
	 *
	 * @return void
	 */
	public function testHyphenatedKeyIsMatchedWhole(): void {
		$css = (new BrandCssCut())->css(blocks: $this->blocks(), key: 'other-brand');

		$this->assertStringEndsWith(suffix: ".other-brand-theme {\n  --other-blue: #00a;\n}\n", string: $css);
		$this->assertStringNotContainsString(needle: '.acme-theme', haystack: $css);
		$this->assertNull(actual: (new BrandCssCut())->css(blocks: $this->blocks(), key: 'brand'));
	}//end testHyphenatedKeyIsMatchedWhole()

	/**
	 * An unknown brand has no cut; with two blocks for one brand, the later one is used.
	 *
	 * @return void
	 */
	public function testUnknownBrandIsNullAndLaterBlockWins(): void {
		$blocks = $this->blocks();
		$this->assertNull(actual: (new BrandCssCut())->css(blocks: $blocks, key: 'missing'));

		$blocks[] = ['selector' => '.acme-theme', 'declarations' => ['--acme-blue' => '#11f']];
		$this->assertStringEndsWith(
			suffix: ".acme-theme {\n  --acme-blue: #11f;\n}\n",
			string: (new BrandCssCut())->css(blocks: $blocks, key: 'acme')
		);
	}//end testUnknownBrandIsNullAndLaterBlockWins()
}//end class
