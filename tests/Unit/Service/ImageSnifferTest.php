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
}//end class
