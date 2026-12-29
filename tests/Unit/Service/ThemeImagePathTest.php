<?php

/**
 * Unit tests for ThemeImagePath: the path core reads an image slot from.
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V.
 *
 * @category Test
 * @package  OCA\Thematiq\Tests\Unit\Service
 *
 * @author    Conduction Development Team <dev@conduction.nl>
 * @copyright 2026 Conduction B.V.
 * @license   EUPL-1.2 https://joinup.ec.europa.eu/collection/eupl/eupl-text-eupl-12
 *
 * @link https://conduction.nl
 *
 * @spec openspec/specs/theming-sync/spec.md
 */

declare(strict_types=1);

namespace OCA\Thematiq\Tests\Unit\Service;

use OCA\Thematiq\Service\FaviconRasteriser;
use OCA\Thematiq\Service\RuntimeFile\RuntimeFileLocator;
use OCA\Thematiq\Service\ThemeImagePath;
use PHPUnit\Framework\TestCase;

/**
 * Tests that an image slot resolves to the located file, and a favicon to its raster.
 */
class ThemeImagePathTest extends TestCase {
	/**
	 * A slot whose file is not found has no path, and nothing is rasterised.
	 *
	 * @return void
	 */
	public function testNoFileGivesNull(): void {
		$files = $this->createMock(type: RuntimeFileLocator::class);
		$files->method('localPath')->with('logo.svg')->willReturn(null);
		$favicons = $this->createMock(type: FaviconRasteriser::class);
		$favicons->expects($this->never())->method('rasterPath');

		$path = new ThemeImagePath(files: $files, favicons: $favicons);
		$this->assertNull(actual: $path->forSlot(imageKey: 'favicon', name: 'logo.svg'));
	}//end testNoFileGivesNull()

	/**
	 * A non-favicon slot returns the located path untouched.
	 *
	 * @return void
	 */
	public function testOtherSlotReturnsLocatedPath(): void {
		$files = $this->createMock(type: RuntimeFileLocator::class);
		$files->method('localPath')->with('logo.png')->willReturn('/tmp/logo.png');
		$favicons = $this->createMock(type: FaviconRasteriser::class);
		$favicons->expects($this->never())->method('rasterPath');

		$path = new ThemeImagePath(files: $files, favicons: $favicons);
		$this->assertSame(expected: '/tmp/logo.png', actual: $path->forSlot(imageKey: 'logo', name: 'logo.png'));
	}//end testOtherSlotReturnsLocatedPath()

	/**
	 * A favicon is handed to the rasteriser and its result is the path.
	 *
	 * @return void
	 */
	public function testFaviconIsRasterised(): void {
		$files = $this->createMock(type: RuntimeFileLocator::class);
		$files->method('localPath')->with('fav.svg')->willReturn('/tmp/fav.svg');
		$favicons = $this->createMock(type: FaviconRasteriser::class);
		$favicons->expects($this->once())->method('rasterPath')->with('/tmp/fav.svg')->willReturn('/tmp/fav.png');

		$path = new ThemeImagePath(files: $files, favicons: $favicons);
		$this->assertSame(expected: '/tmp/fav.png', actual: $path->forSlot(imageKey: 'favicon', name: 'fav.svg'));
	}//end testFaviconIsRasterised()
}//end class
