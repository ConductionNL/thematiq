<?php

/**
 * Unit tests for the branded mail button renderer.
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V.
 */

declare(strict_types=1);

namespace OCA\Thematiq\Tests\Unit\Mail;

use OCA\Thematiq\Mail\BrandedMailButtons;
use OCA\Thematiq\Mail\MailButton;
use OCA\Thematiq\Mail\MailButtonPair;
use PHPUnit\Framework\TestCase;

/**
 * Buttons take the theme colours; texts are escaped for HTML and left plain for text mail.
 */
class BrandedMailButtonsTest extends TestCase {

	/**
	 * Build the renderer with a fixed theme.
	 *
	 * @return BrandedMailButtons
	 */
	private function buttons(): BrandedMailButtons {
		return new BrandedMailButtons(['primaryColor' => '#154273', 'primaryTextColor' => '#ffffff']);
	}//end buttons()

	/**
	 * Without a plain text the HTML text is escaped and the plain text is the raw label.
	 *
	 * @return void
	 */
	public function testTextsEscapeWhenThereIsNoPlainText(): void {
		self::assertSame(['Tom &amp; Jerry', 'Tom & Jerry'], $this->buttons()->texts('Tom & Jerry', ''));
	}//end testTextsEscapeWhenThereIsNoPlainText()

	/**
	 * A given plain text is used as is next to the label.
	 *
	 * @return void
	 */
	public function testTextsKeepAGivenPlainText(): void {
		self::assertSame(['Open', 'Open it'], $this->buttons()->texts('Open', 'Open it'));
		self::assertSame(['Open', false], $this->buttons()->texts('Open', false));
	}//end testTextsKeepAGivenPlainText()

	/**
	 * The parts carry the same url with the html and plain label.
	 *
	 * @return void
	 */
	public function testPartsSplitHtmlAndPlain(): void {
		[$html, $plain] = $this->buttons()->parts(new MailButton('A & B', 'https://x.test/'), '');
		self::assertSame('A &amp; B', $html->text);
		self::assertSame('A & B', $plain->text);
		self::assertSame('https://x.test/', $html->url);
		self::assertSame('https://x.test/', $plain->url);
	}//end testPartsSplitHtmlAndPlain()

	/**
	 * A single button fills the template with the theme colours in order.
	 *
	 * @return void
	 */
	public function testButtonFillsTheTemplate(): void {
		self::assertSame('#154273|#154273|https://x.test/|#154273|#ffffff|#ffffff|Open', $this->buttons()->button('%s|%s|%s|%s|%s|%s|%s', new MailButton('Open', 'https://x.test/')));
	}//end testButtonFillsTheTemplate()

	/**
	 * A button pair fills nine template slots, the right button last.
	 *
	 * @return void
	 */
	public function testGroupFillsTheTemplate(): void {
		$pair = new MailButtonPair(new MailButton('L', 'https://l.test/'), new MailButton('R', 'https://r.test/'));
		self::assertSame(
			'#154273|#154273|https://l.test/|#154273|#ffffff|#ffffff|L|https://r.test/|R',
			$this->buttons()->group('%s|%s|%s|%s|%s|%s|%s|%s|%s', $pair)
		);
	}//end testGroupFillsTheTemplate()

	/**
	 * A plain line prefixes the label unless the label is false.
	 *
	 * @return void
	 */
	public function testPlainLine(): void {
		self::assertSame('Open: https://x.test/' . PHP_EOL, $this->buttons()->plainLine('Open', 'https://x.test/'));
		self::assertSame('https://x.test/' . PHP_EOL, $this->buttons()->plainLine(false, 'https://x.test/'));
	}//end testPlainLine()

	/**
	 * The plain group lists both buttons on their own lines.
	 *
	 * @return void
	 */
	public function testGroupPlain(): void {
		$pair = new MailButtonPair(new MailButton('L', 'https://l.test/'), new MailButton('R', 'https://r.test/'));
		self::assertSame(
			PHP_EOL . 'L: https://l.test/' . PHP_EOL . 'R: https://r.test/' . PHP_EOL . PHP_EOL,
			$this->buttons()->groupPlain($pair)
		);
	}//end testGroupPlain()
}//end class
