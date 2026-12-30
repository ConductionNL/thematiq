<?php

/**
 * CssBlockReader reads top-level selector blocks and their custom properties.
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V.
 *
 * @category  Test
 * @package   OCA\Thematiq\Tests\Unit
 * @author    Conduction <info@conduction.nl>
 * @copyright 2026 Conduction B.V.
 * @license   EUPL-1.2 https://joinup.ec.europa.eu/collection/eupl/eupl-text-eupl-12
 * @link      https://github.com/ConductionNL/thematiq
 *
 * @spec openspec/specs/multi-brand-token-sources/spec.md#requirement-a-multi-brand-source-is-recognised-by-its-content
 */

declare(strict_types=1);

namespace OCA\Thematiq\Tests\Unit\Service;

use OCA\Thematiq\Service\CssBlockReader;
use PHPUnit\Framework\TestCase;

/**
 * CssBlockReader returns each top-level rule block with its custom properties.
 */
class CssBlockReaderTest extends TestCase {

	/**
	 * Two blocks come back in source order with trimmed selectors and values.
	 *
	 * @return void
	 */
	public function testReadsBlocksInOrderWithTrimmedDeclarations(): void {
		$css = ":root {\n --a-b: #fff;\n --c_d :  12px ;\n}\n.dark , .night{--a-b:#000}";

		$blocks = (new CssBlockReader())->blocks($css);

		$this->assertSame(
			[
				['selector' => ':root', 'declarations' => ['--a-b' => '#fff', '--c_d' => '12px']],
				['selector' => '.dark ,' . ' .night', 'declarations' => ['--a-b' => '#000']],
			],
			$blocks
		);
	}//end testReadsBlocksInOrderWithTrimmedDeclarations()

	/**
	 * Comments are removed, so a commented-out property is not read.
	 *
	 * @return void
	 */
	public function testCommentsAreIgnored(): void {
		$css = "/* header { --x: 1; } */\n:root { /* --y: 2; */ --z: 3; }";

		$blocks = (new CssBlockReader())->blocks($css);

		$this->assertCount(1, $blocks);
		$this->assertSame(['--z' => '3'], $blocks[0]['declarations']);
	}//end testCommentsAreIgnored()

	/**
	 * At-rules are skipped and ordinary properties are not custom properties.
	 *
	 * @return void
	 */
	public function testSkipsAtRulesAndPlainProperties(): void {
		$css = "@import 'x.css';\n.btn { color: red; --k: v; }";

		$blocks = (new CssBlockReader())->blocks($css);

		$this->assertSame([['selector' => '.btn', 'declarations' => ['--k' => 'v']]], $blocks);
	}//end testSkipsAtRulesAndPlainProperties()

	/**
	 * A stylesheet without blocks yields an empty list, and an empty block an empty map.
	 *
	 * @return void
	 */
	public function testEmptyInputs(): void {
		$reader = new CssBlockReader();

		$this->assertSame([], $reader->blocks(''));
		$this->assertSame([['selector' => '.a', 'declarations' => []]], $reader->blocks('.a {}'));
	}//end testEmptyInputs()
}//end class
