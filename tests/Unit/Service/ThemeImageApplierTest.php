<?php

/**
 * Unit tests for the theme image path, core store and applier trio.
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V.
 */

declare(strict_types=1);

namespace OCA\Thematiq\Tests\Unit\Service;

use OCA\Theming\ImageManager;
use OCA\Theming\ThemingDefaults;
use OCA\Thematiq\Service\FaviconRasteriser;
use OCA\Thematiq\Service\RuntimeFile\RuntimeFileLocator;
use OCA\Thematiq\Service\ThemeImageApplier;
use OCA\Thematiq\Service\ThemeImageCore;
use OCA\Thematiq\Service\ThemeImagePath;
use PHPUnit\Framework\TestCase;

/**
 * Resolving a slot's file, storing it in core theming and applying a parameter set.
 */
class ThemeImageApplierTest extends TestCase {

	/**
	 * A non-favicon slot uses the located path untouched.
	 *
	 * @return void
	 */
	public function testPathForLogoIsNotRasterised(): void {
		$files = $this->createMock(RuntimeFileLocator::class);
		$files->method('localPath')->with(name: 'logo.svg')->willReturn('/data/logo.svg');
		$favicons = $this->createMock(FaviconRasteriser::class);
		$favicons->expects(self::never())->method('rasterPath');

		self::assertSame('/data/logo.svg', (new ThemeImagePath($files, $favicons))->forSlot('logo', 'logo.svg'));
	}//end testPathForLogoIsNotRasterised()

	/**
	 * The favicon slot goes through the rasteriser.
	 *
	 * @return void
	 */
	public function testPathForFaviconIsRasterised(): void {
		$files = $this->createMock(RuntimeFileLocator::class);
		$files->method('localPath')->willReturn('/data/fav.svg');
		$favicons = $this->createMock(FaviconRasteriser::class);
		$favicons->expects(self::once())->method('rasterPath')->with(path: '/data/fav.svg')->willReturn('/data/fav.png');

		self::assertSame('/data/fav.png', (new ThemeImagePath($files, $favicons))->forSlot('favicon', 'fav.svg'));
	}//end testPathForFaviconIsRasterised()

	/**
	 * A missing file stays missing and the rasteriser is not asked.
	 *
	 * @return void
	 */
	public function testPathForMissingFileIsNull(): void {
		$files = $this->createMock(RuntimeFileLocator::class);
		$files->method('localPath')->willReturn(null);
		$favicons = $this->createMock(FaviconRasteriser::class);
		$favicons->expects(self::never())->method('rasterPath');

		self::assertNull((new ThemeImagePath($files, $favicons))->forSlot('favicon', 'gone.svg'));
	}//end testPathForMissingFileIsNull()

	/**
	 * A stored image records its mime type in the theming settings.
	 *
	 * @return void
	 */
	public function testCoreStoreRecordsTheMime(): void {
		$images = $this->createMock(ImageManager::class);
		$images->method('updateImage')->with(key: 'logo', tmpFile: '/data/logo.svg')->willReturn('image/svg+xml');
		$defaults = $this->createMock(ThemingDefaults::class);
		$defaults->expects(self::once())->method('set')->with(setting: 'logoMime', value: 'image/svg+xml');

		self::assertTrue((new ThemeImageCore($images, $defaults))->store('logo', '/data/logo.svg'));
	}//end testCoreStoreRecordsTheMime()

	/**
	 * A rejected image reports failure and records nothing.
	 *
	 * @return void
	 */
	public function testCoreStoreFailureWritesNothing(): void {
		$images = $this->createMock(ImageManager::class);
		$images->method('updateImage')->willThrowException(new \Exception('bad image'));
		$defaults = $this->createMock(ThemingDefaults::class);
		$defaults->expects(self::never())->method('set');

		self::assertFalse((new ThemeImageCore($images, $defaults))->store('logo', '/data/x'));
	}//end testCoreStoreFailureWritesNothing()

	/**
	 * Build an applier over real path and core objects with mocked leaf collaborators.
	 *
	 * @param ?string                                                       $located  What the locator finds.
	 * @param \PHPUnit\Framework\MockObject\MockObject|null              $images   Image manager double.
	 * @param \PHPUnit\Framework\MockObject\MockObject|null              $defaults Theming defaults double.
	 *
	 * @return ThemeImageApplier
	 */
	private function applier(?string $located, $images=null, $defaults=null): ThemeImageApplier {
		$files = $this->createMock(RuntimeFileLocator::class);
		$files->method('localPath')->willReturn($located);
		$paths = new ThemeImagePath($files, $this->createMock(FaviconRasteriser::class));
		$core  = new ThemeImageCore(
			$images ?? $this->createMock(ImageManager::class),
			$defaults ?? $this->createMock(ThemingDefaults::class)
		);
		return new ThemeImageApplier($paths, $core);
	}//end applier()

	/**
	 * Nothing is stored when the slot is absent or empty.
	 *
	 * @return void
	 */
	public function testApplyIgnoresAbsentAndEmptySlots(): void {
		$images = $this->createMock(ImageManager::class);
		$images->expects(self::never())->method('updateImage');
		$applier = $this->applier('/data/x.svg', $images);

		self::assertFalse($applier->apply([], 'logo'));
		self::assertFalse($applier->apply(['logo' => ''], 'logo'));
	}//end testApplyIgnoresAbsentAndEmptySlots()

	/**
	 * A slot whose file cannot be found stores nothing.
	 *
	 * @return void
	 */
	public function testApplyWithUnresolvedFile(): void {
		$images = $this->createMock(ImageManager::class);
		$images->expects(self::never())->method('updateImage');

		self::assertFalse($this->applier(null, $images)->apply(['logo' => 'x.svg'], 'logo'));
	}//end testApplyWithUnresolvedFile()

	/**
	 * A resolved file is stored and its mime recorded.
	 *
	 * @return void
	 */
	public function testApplyStoresTheResolvedFile(): void {
		$images = $this->createMock(ImageManager::class);
		$images->expects(self::once())->method('updateImage')->with(key: 'logo', tmpFile: '/data/x.svg')->willReturn('image/svg+xml');
		$defaults = $this->createMock(ThemingDefaults::class);
		$defaults->expects(self::once())->method('set')->with(setting: 'logoMime', value: 'image/svg+xml');

		self::assertTrue($this->applier('/data/x.svg', $images, $defaults)->apply(['logo' => 'x.svg'], 'logo'));
	}//end testApplyStoresTheResolvedFile()

	/**
	 * A core rejection makes the apply report failure.
	 *
	 * @return void
	 */
	public function testApplyReportsACoreRejection(): void {
		$images = $this->createMock(ImageManager::class);
		$images->method('updateImage')->willThrowException(new \Exception('bad'));

		self::assertFalse($this->applier('/data/x.svg', $images)->apply(['logo' => 'x.svg'], 'logo'));
	}//end testApplyReportsACoreRejection()
}//end class
