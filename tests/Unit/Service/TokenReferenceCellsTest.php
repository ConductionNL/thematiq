<?php

/**
 * Unit tests for the token reference table cells.
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V.
 */

declare(strict_types=1);

namespace OCA\Thematiq\Tests\Unit\Service;

use OCA\Thematiq\Service\TokenReferenceCells;
use PHPUnit\Framework\TestCase;

/**
 * Renders token values as markdown or html cells, escaping what a table cannot hold.
 */
class TokenReferenceCellsTest extends TestCase {

	/**
	 * Hex, rgb and hsl values are colours; words are not.
	 *
	 * @return void
	 */
	public function testIsColour(): void {
		$cells = new TokenReferenceCells();
		foreach (['#fff', ' #154273 ', '#11223344', 'rgb(1, 2, 3)', 'rgba(0,0,0,.5)', 'hsl(210 50% 40%)'] as $colour) {
			self::assertTrue($cells->isColour($colour), $colour);
		}
		foreach (['red', '#12', 'var(--a)', 'url(x)'] as $other) {
			self::assertFalse($cells->isColour($other), $other);
		}
	}//end testIsColour()

	/**
	 * A plain markdown value is code with the table breakers escaped.
	 *
	 * @return void
	 */
	public function testMdPlainValue(): void {
		$cells = new TokenReferenceCells();
		self::assertSame('', $cells->mdPlainValue(''));
		self::assertSame("`a'b\\|c`", $cells->mdPlainValue('a`b|c'));
	}//end testMdPlainValue()

	/**
	 * A colour value gets a swatch image, other values stay code.
	 *
	 * @return void
	 */
	public function testMdValue(): void {
		$cells = new TokenReferenceCells();
		self::assertSame('', $cells->mdValue(''));
		self::assertSame('`1rem`', $cells->mdValue('1rem'));
		$colour = $cells->mdValue('#fff');
		self::assertStringStartsWith('![](data:image/svg+xml,', $colour);
		self::assertStringContainsString(rawurlencode('fill="#fff"'), $colour);
		self::assertStringEndsWith(') `#fff`', $colour);
	}//end testMdValue()

	/**
	 * Markup characters are stripped from free text and brackets turn to parentheses.
	 *
	 * @return void
	 */
	public function testMdText(): void {
		self::assertSame('a(b)c', (new TokenReferenceCells())->mdText('a[b]<c>{|}'));
	}//end testMdText()

	/**
	 * Up to five paints are listed, more are counted.
	 *
	 * @return void
	 */
	public function testPaints(): void {
		$cells = new TokenReferenceCells();
		self::assertSame('a, b', $cells->paints(['a', 'b']));
		self::assertSame('a, b, c, d, e', $cells->paints(['a', 'b', 'c', 'd', 'e']));
		self::assertSame('a, b, c, d, e and 2 more', $cells->paints(['a', 'b', 'c', 'd', 'e', 'f', 'g']));
	}//end testPaints()

	/**
	 * Html values are escaped and colours get a hidden swatch.
	 *
	 * @return void
	 */
	public function testHtmlValue(): void {
		$cells = new TokenReferenceCells();
		self::assertSame('', $cells->htmlValue(''));
		self::assertSame('<code>a &lt;b&gt; &amp; &quot;c&quot;</code>', $cells->htmlValue('a <b> & "c"'));
		self::assertSame(
			'<span class="swatch" aria-hidden="true" style="background:#fff"></span> <code>#fff</code>',
			$cells->htmlValue('#fff')
		);
	}//end testHtmlValue()

	/**
	 * A markdown row joins five cells and collapses an empty one.
	 *
	 * @return void
	 */
	public function testMarkdownRow(): void {
		$cells = new TokenReferenceCells();
		$row   = ['name' => '--a', 'value' => '1rem', 'dark' => '', 'source' => 'nldesign', 'paints' => ['x']];
		self::assertSame('| `--a` | `1rem` | | nldesign | x |', $cells->markdownRow($row, 'mdPlainValue'));
	}//end testMarkdownRow()

	/**
	 * The html table has the header and one escaped row per token.
	 *
	 * @return void
	 */
	public function testHtmlTable(): void {
		$cells = new TokenReferenceCells();
		$html  = $cells->htmlTable([['name' => '--a<b', 'value' => '#fff', 'dark' => '', 'source' => 'own', 'paints' => ['`p`']]]);
		self::assertStringStartsWith('<table>', $html);
		self::assertStringContainsString('<th scope="col">Token</th>', $html);
		self::assertStringContainsString('<code>--a&lt;b</code>', $html);
		self::assertStringContainsString('<td>own</td><td>p</td></tr>', $html);
		self::assertStringEndsWith("</tbody>\n</table>\n", $html);
	}//end testHtmlTable()
}//end class
