<?php

/**
 * Tests for the bulk runs in CssDeclarationScanner::scan().
 *
 * @category Test
 * @package  OCA\Thematiq\Tests\Unit\Service
 *
 * @author    Conduction Development Team <info@conduction.nl>
 * @copyright 2026 Conduction B.V.
 * @license   EUPL-1.2 https://joinup.ec.europa.eu/collection/eupl/eupl-text-eupl-12
 *
 * @link https://github.com/ConductionNL/thematiq
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>
 *
 * @spec openspec/specs/token-import-export/spec.md
 */

declare(strict_types=1);

namespace OCA\Thematiq\Tests\Unit\Service;

use OCA\Thematiq\Service\CssDeclarationScanner;
use PHPUnit\Framework\Attributes\CoversClass;
use PHPUnit\Framework\TestCase;

/**
 * The scanner copies runs of plain bytes in one go; a run must stop at every
 * byte that changes its state, inside and outside a string.
 */
#[CoversClass(\OCA\Thematiq\Service\CssDeclarationScanner::class)]
class CssDeclarationScannerRunsTest extends TestCase {

	/**
	 * A run inside a string stops at an escape and at the closing quote only.
	 *
	 * @return void
	 */
	public function testARunInsideAStringStopsAtTheEscapeAndTheClosingQuote(): void {
		$result = (new CssDeclarationScanner(content: "--a: 'x;y}(\\'z/*' ; --b: \"it's;\"; --c: 3"))->scan();

		$this->assertSame(expected: ['--a' => "'x;y}(\\'z/*'", '--b' => "\"it's;\"", '--c' => '3'], actual: $result);
	}//end testARunInsideAStringStopsAtTheEscapeAndTheClosingQuote()

	/**
	 * A run outside a string stops at a slash, so comments are still skipped and a lone slash kept.
	 *
	 * @return void
	 */
	public function testARunOutsideAStringStopsAtASlash(): void {
		$result = (new CssDeclarationScanner(content: ":root { --a: 1 / 2; /* --b: 'no; */ --c: url(a;b) }"))->scan();

		$this->assertSame(expected: ['--a' => '1 / 2', '--c' => 'url(a;b)'], actual: $result);
	}//end testARunOutsideAStringStopsAtASlash()

	/**
	 * A large stylesheet parses every declaration, with values holding brackets and strings.
	 *
	 * @return void
	 */
	public function testALargeStylesheetParsesEveryDeclaration(): void {
		$css = ":root {\n";
		$expected = [];
		for ($i = 0; $i < 3000; $i++) {
			$value = $i . 'px';
			if ($i % 3 === 0) {
				$value = 'var(--x-' . $i . ', #' . sprintf('%06x', $i) . ')';
			} elseif ($i % 3 === 1) {
				$value = "'f;" . $i . "'";
			}

			$css .= '  /* token ' . $i . " */\n  --t-" . $i . ': ' . $value . ";\n";
			$expected['--t-' . $i] = $value;
		}

		$css .= "}\n";

		$this->assertSame(expected: $expected, actual: (new CssDeclarationScanner(content: $css))->scan());
	}//end testALargeStylesheetParsesEveryDeclaration()
}//end class
