<?php

/**
 * Thematiq Image Sniffer Test.
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V.
 *
 * @category  Test
 * @package   OCA\Thematiq
 * @author    Conduction <info@conduction.nl>
 * @copyright 2026 Conduction B.V.
 * @license   EUPL-1.2 https://joinup.ec.europa.eu/collection/eupl/eupl-text-eupl-12
 * @link      https://github.com/ConductionNL/thematiq
 *
 * @spec openspec/specs/per-app-theming/spec.md
 */

declare(strict_types=1);

namespace OCA\Thematiq\Tests\Unit\Service;

use OCA\Thematiq\Service\ImageSniffer;
use PHPUnit\Framework\Attributes\CoversClass;
use PHPUnit\Framework\TestCase;

/**
 * The image type is read from the first bytes, not from the browser's claim.
 */
#[CoversClass(ImageSniffer::class)]
class ImageSnifferTest extends TestCase {

	/**
	 * Each known signature maps to its type; anything else is null.
	 *
	 * @return void
	 */
	public function testTypeFromSignature(): void {
		$sniffer = new ImageSniffer();
		$this->assertSame(expected: 'image/png', actual: $sniffer->type(bytes: "\x89PNG\r\n\x1a\nrest"));
		$this->assertSame(expected: 'image/jpeg', actual: $sniffer->type(bytes: "\xFF\xD8\xFF\xE0rest"));
		$this->assertSame(expected: 'image/webp', actual: $sniffer->type(bytes: "RIFF\x00\x00\x00\x00WEBPVP8 "));
		$this->assertSame(expected: 'image/svg+xml', actual: $sniffer->type(bytes: '<?xml version="1.0"?><svg xmlns="x"/>'));
		$this->assertNull(actual: $sniffer->type(bytes: "RIFF\x00\x00\x00\x00WAVE"));
		$this->assertNull(actual: $sniffer->type(bytes: 'GIF89a'));
	}//end testTypeFromSignature()

	/**
	 * A plain SVG, also one whose text contains the letters "on", is safe to serve.
	 *
	 * @return void
	 */
	public function testAPlainSvgIsSafe(): void {
		$sniffer = new ImageSniffer();
		$this->assertTrue(condition: $sniffer->isSafeSvg(svg: '<svg xmlns="http://www.w3.org/2000/svg"><path d="M0 0h1v1z"/></svg>'));
		$this->assertTrue(condition: $sniffer->isSafeSvg(svg: '<svg><text>one on one, only a salon</text></svg>'));
	}//end testAPlainSvgIsSafe()

	/**
	 * Each way to run code from an SVG makes it unsafe, in any letter case and spacing.
	 *
	 * @return void
	 */
	public function testAnSvgThatCanRunCodeIsUnsafe(): void {
		$sniffer = new ImageSniffer();
		$unsafe = [
			'script tag' => '<svg><script>alert(1)</script></svg>',
			'spaced script tag' => '<svg>< SCRIPT >alert(1)</svg>',
			'foreign object' => '<svg><foreignObject><div/></foreignObject></svg>',
			'event handler' => '<svg onload="x()"><rect/></svg>',
			'event handler with spaces' => '<svg><rect ONCLICK = "x()"/></svg>',
			'javascript address' => '<svg><a href="JavaScript :x()"><rect/></a></svg>',
			'entity declaration' => '<!DOCTYPE svg [<!ENTITY x "y">]><svg>&x;</svg>',
			'html data address' => '<svg><image href="data:text/html,<b>x</b>"/></svg>',
		];

		foreach ($unsafe as $name => $svg) {
			$this->assertFalse(condition: $sniffer->isSafeSvg(svg: $svg), message: $name);
		}
	}//end testAnSvgThatCanRunCodeIsUnsafe()

	/**
	 * The type is SVG behind an XML prolog, comments and a doctype, and not for text that merely mentions svg.
	 *
	 * @return void
	 */
	public function testSvgTypeIgnoresPrologCommentsAndDoctype(): void {
		$sniffer = new ImageSniffer();
		$svg = "  <?xml version=\"1.0\"?>\n<!-- made by hand -->\n<!DOCTYPE svg>\n<svg viewBox=\"0 0 1 1\"/>";
		$this->assertSame(expected: 'image/svg+xml', actual: $sniffer->type(bytes: $svg));
		$this->assertNull(actual: $sniffer->type(bytes: '<html><body><svg></svg></body></html>'));
		$this->assertNull(actual: $sniffer->type(bytes: 'plain text with <svg> in it'));
	}//end testSvgTypeIgnoresPrologCommentsAndDoctype()
}//end class
