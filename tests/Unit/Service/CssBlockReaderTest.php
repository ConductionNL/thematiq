<?php

/**
 * Unit tests for reading a stylesheet as selector blocks of custom properties.
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V.
 *
 * @spec openspec/specs/multi-brand-token-sources/spec.md#requirement-a-multi-brand-source-is-recognised-by-its-content
 */

declare(strict_types=1);

namespace OCA\Thematiq\Tests\Unit\Service;

use OCA\Thematiq\Service\CssBlockReader;
use PHPUnit\Framework\TestCase;

/**
 * Each rule becomes its selector and its custom properties; comments and other declarations are left out.
 */
class CssBlockReaderTest extends TestCase {

	/**
	 * Blocks keep their order, their trimmed selector and only their custom properties.
	 *
	 * @return void
	 */
	public function testBlocksKeepSelectorAndCustomProperties(): void {
		$css = "/* brand sheet { --gone: 1 } */\n"
			. ":root {\n  --space-m : 16px;\n  color: red;\n  --font: 'Inter', sans-serif\n}\n"
			. ".acme-theme { --acme-blue: #00f; --acme-blue: #11f; }\n";

		$this->assertSame(
			expected: [
				['selector' => ':root', 'declarations' => ['--space-m' => '16px', '--font' => "'Inter', sans-serif"]],
				['selector' => '.acme-theme', 'declarations' => ['--acme-blue' => '#11f']],
			],
			actual: (new CssBlockReader())->blocks(css: $css)
		);
	}//end testBlocksKeepSelectorAndCustomProperties()

	/**
	 * A rule inside an at-rule is read by its own selector; the at-rule itself is no block.
	 *
	 * @return void
	 */
	public function testRuleInsideAnAtRuleIsReadOnItsOwn(): void {
		$css = "@import url(base.css);\n@media (prefers-color-scheme: dark) {\n  .acme-theme--dark { --acme-blue: #003; }\n}\n";

		$this->assertSame(
			expected: [['selector' => '.acme-theme--dark', 'declarations' => ['--acme-blue' => '#003']]],
			actual: (new CssBlockReader())->blocks(css: $css)
		);
	}//end testRuleInsideAnAtRuleIsReadOnItsOwn()

	/**
	 * A rule without custom properties is a block with none; an empty sheet has no blocks.
	 *
	 * @return void
	 */
	public function testEmptyRuleAndEmptySheet(): void {
		$reader = new CssBlockReader();

		$this->assertSame(
			expected: [['selector' => 'body', 'declarations' => []]],
			actual: $reader->blocks(css: 'body { margin: 0; }')
		);
		$this->assertSame(expected: [], actual: $reader->blocks(css: ''));
	}//end testEmptyRuleAndEmptySheet()
}//end class
