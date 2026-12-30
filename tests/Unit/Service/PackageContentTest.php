<?php

/**
 * PackageContent holds the bundle and the fonts of a branding package.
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
 * @spec openspec/specs/theme-as-code/spec.md
 */

declare(strict_types=1);

namespace OCA\Thematiq\Tests\Unit\Service;

use OCA\Thematiq\Service\PackageContent;
use PHPUnit\Framework\TestCase;

/**
 * PackageContent carries the bundle and the font bytes unchanged and read-only.
 */
class PackageContentTest extends TestCase {

	/**
	 * Both constructor arguments are exposed as given.
	 *
	 * @return void
	 */
	public function testExposesBundleAndFonts(): void {
		$content = new PackageContent(['name' => 'brand'], ['marianne' => 'BYTES']);

		$this->assertSame(['name' => 'brand'], $content->bundle);
		$this->assertSame(['marianne' => 'BYTES'], $content->fonts);
	}//end testExposesBundleAndFonts()

	/**
	 * The properties are readonly: assigning one throws.
	 *
	 * @return void
	 */
	public function testPropertiesAreReadonly(): void {
		$content = new PackageContent([], []);

		$this->expectException(\Error::class);
		// @phpstan-ignore-next-line
		$content->bundle = ['changed' => true];
	}//end testPropertiesAreReadonly()
}//end class
