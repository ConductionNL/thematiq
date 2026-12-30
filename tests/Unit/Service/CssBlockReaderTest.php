<?php

/**
 * Unit tests for CssBlockReader, which reads the top-level rule blocks and their
 * custom properties from built theme CSS.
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
 * Each block keeps its selector and only its custom properties; comments and at-rules are dropped.
 */
class CssBlockReaderTest extends TestCase {

	/**
	 * A block gives its trimmed selector and its custom properties, with trimmed values.
	 *
	 * @return void
	 */
	public function testABlockGivesItsSelectorAndCustomProperties(): void {
		$blocks = (new CssBlockReader())->blocks(":root {\n  --brand-primary : #154273 ;\n  --brand-radius:4px;\n}");

		$this->assertSame(
			expected: [['selector' => ':root', 'declarations' => ['--brand-primary' => '#154273', '--brand-radius' => '4px']]],
			actual: $blocks
		);
	}

	/**
	 * Ordinary declarations are not custom properties, so they are left out of the map.
	 *
	 * @return void
	 */
	public function testOrdinaryDeclarationsAreLeftOut(): void {
		$blocks = (new CssBlockReader())->blocks('.a { color: red; --x: 1 }');

		$this->assertSame(expected: [['selector' => '.a', 'declarations' => ['--x' => '1']]], actual: $blocks);
	}

	/**
	 * Several blocks come back in stylesheet order, and a block without custom properties has an empty map.
	 *
	 * @return void
	 */
	public function testSeveralBlocksKeepTheirOrder(): void {
		$blocks = (new CssBlockReader())->blocks('.b{--y:2} .c{color:blue} .d{--z:3;}');

		$this->assertSame(expected: ['.b', '.c', '.d'], actual: array_column($blocks, 'selector'));
		$this->assertSame(expected: ['--y' => '2'], actual: $blocks[0]['declarations']);
		$this->assertSame(expected: [], actual: $blocks[1]['declarations']);
		$this->assertSame(expected: ['--z' => '3'], actual: $blocks[2]['declarations']);
	}

	/**
	 * A commented-out block is not read, also when the comment spans lines.
	 *
	 * @return void
	 */
	public function testCommentsAreRemoved(): void {
		$blocks = (new CssBlockReader())->blocks("/* .gone { --old: 1 } \n still gone */ .kept { --new: 2 }");

		$this->assertSame(expected: [['selector' => '.kept', 'declarations' => ['--new' => '2']]], actual: $blocks);
	}

	/**
	 * An at-rule with a nested block is skipped; a plain at-rule line does not leak into a selector.
	 *
	 * @return void
	 */
	public function testAtRulesAreSkipped(): void {
		$css = '@import url("x.css"); @media (min-width: 1px) { .inner { --m: 1 } } .outer { --o: 2 }';
		$blocks = (new CssBlockReader())->blocks($css);

		$selectors = array_column($blocks, 'selector');
		$this->assertContains(needle: '.outer', haystack: $selectors);
		$this->assertNotContains(needle: '@media (min-width: 1px)', haystack: $selectors);
		foreach ($blocks as $block) {
			$this->assertStringNotContainsString(needle: '@', haystack: $block['selector']);
		}
	}

	/**
	 * An empty stylesheet has no blocks.
	 *
	 * @return void
	 */
	public function testAnEmptyStylesheetHasNoBlocks(): void {
		$this->assertSame(expected: [], actual: (new CssBlockReader())->blocks(''));
	}
}
