<?php

/**
 * Unit tests for CssDeclarationScanner: the custom property declarations of a
 * piece of CSS, with comments, quotes and parentheses handled.
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V.
 *
 * @spec openspec/specs/token-import-export/spec.md
 */

declare(strict_types=1);

namespace OCA\Thematiq\Tests\Unit\Service;

use OCA\Thematiq\Service\CssDeclarationScanner;
use PHPUnit\Framework\Attributes\DataProvider;
use PHPUnit\Framework\TestCase;

/**
 * Only `--name: value` declarations are returned, each with a clean value.
 */
class CssDeclarationScannerTest extends TestCase {

	/**
	 * CSS and the declarations it holds.
	 *
	 * @return array<string, array{0: string, 1: array<string, string>}>
	 */
	public static function stylesheets(): array {
		return [
			'two declarations'                => [':root { --a: 1px; --b: #fff; }', ['--a' => '1px', '--b' => '#fff']],
			'important is stripped'           => [':root{--a:1px !important;--b : red ! IMPORTANT}', ['--a' => '1px', '--b' => 'red']],
			'a comment is skipped'            => ['/* it\'s a comment --x: 9; */ :root { --a: 1px; }', ['--a' => '1px']],
			'a semicolon in a string'         => [':root { --font: "Open; Sans", serif; --b: 2; }', ['--font' => '"Open; Sans", serif', '--b' => '2']],
			'a semicolon in a url'            => [':root { --u: url(data:image/png;base64,AAA); --b: 2; }', ['--u' => 'url(data:image/png;base64,AAA)', '--b' => '2']],
			'an escaped quote in a string'    => [':root { --q: "a\\"b;c"; --r: 4; }', ['--q' => '"a\\"b;c"', '--r' => '4']],
			'the last one wins'               => [':root { --a: 1; --a: 2; }', ['--a' => '2']],
			'an empty value is dropped'       => [':root { --e: ; --b: 3; }', ['--b' => '3']],
			'a normal property is ignored'    => [':root { color: red; --b: 3; }', ['--b' => '3']],
			'no terminator on the last one'   => ['--last: 5', ['--last' => '5']],
			'several rules'                   => ['a{--x:1}b{--y:2}', ['--x' => '1', '--y' => '2']],
			'a rule end resets an open paren' => [':root { --m: calc(1px + (2px; --b: 3 } :root { --c: 7; }', ['--m' => 'calc(1px + (2px; --b: 3', '--c' => '7']],
			'empty content'                   => ['', []],
			'an unterminated comment'         => ['/* unterminated --a: 1;', []],
		];
	}//end stylesheets()

	/**
	 * The scan returns the custom properties of the CSS.
	 *
	 * @param string                $css      The CSS.
	 * @param array<string, string> $expected The declarations.
	 *
	 * @return void
	 */
	#[DataProvider('stylesheets')]
	public function testTheScanReturnsTheCustomProperties(string $css, array $expected): void {
		$this->assertSame($expected, (new CssDeclarationScanner(content: $css))->scan());
	}//end testTheScanReturnsTheCustomProperties()

	/**
	 * Scanning twice gives the same result: the scan starts from the beginning.
	 *
	 * @return void
	 */
	public function testScanningTwiceGivesTheSameDeclarations(): void {
		$scanner = new CssDeclarationScanner(content: ':root { --a: 1px; --b: 2px; }');

		$first = $scanner->scan();

		$this->assertSame(['--a' => '1px', '--b' => '2px'], $first);
		$this->assertSame($first, $scanner->scan());
	}//end testScanningTwiceGivesTheSameDeclarations()

	/**
	 * A long run of plain declarations is scanned without losing one.
	 *
	 * @return void
	 */
	public function testALongStylesheetKeepsEveryDeclaration(): void {
		$css      = ':root {';
		$expected = [];
		for ($i = 0; $i < 500; $i++) {
			$css .= ' --token-' . $i . ': ' . $i . 'px;';
			$expected['--token-' . $i] = $i . 'px';
		}

		$css .= ' }';

		$this->assertSame($expected, (new CssDeclarationScanner(content: $css))->scan());
	}//end testALongStylesheetKeepsEveryDeclaration()
}//end class
