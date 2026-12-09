<?php

/**
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V.
 *
 * @spec openspec/specs/platform-properties/spec.md#requirement-the-favicon-is-a-core-image-slot-the-theming-sync-may-fill-req-tplat-003
 */

declare(strict_types=1);

namespace OCA\Thematiq\Tests\Unit\Service;

use OCA\Thematiq\Service\FaviconRasteriser;
use OCP\ITempManager;
use PHPUnit\Framework\TestCase;

/**
 * Core serves the favicon slot as the 512 px PNG touch icon, so an SVG favicon must reach it as
 * a PNG, and a raster favicon as it is.
 *
 * @spec openspec/specs/platform-properties/spec.md#requirement-the-favicon-is-a-core-image-slot-the-theming-sync-may-fill-req-tplat-003
 */
class FaviconRasteriserTest extends TestCase {

	/**
	 * A temp dir holding the test images.
	 *
	 * @var string
	 */
	private string $dir;

	/**
	 * The temp manager mock, handing out files in the temp dir.
	 *
	 * @var ITempManager&\PHPUnit\Framework\MockObject\MockObject
	 */
	private $tempManager;

	/**
	 * Create the temp dir and an SVG favicon.
	 *
	 * @return void
	 */
	protected function setUp(): void {
		parent::setUp();

		$this->dir = sys_get_temp_dir() . '/thematiq-favicon-test-' . uniqid();
		mkdir($this->dir, 0777, true);
		file_put_contents(
			$this->dir . '/favicon.svg',
			'<?xml version="1.0"?><svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 16"><rect width="32" height="16" fill="#a30000"/></svg>'
		);

		$this->tempManager = $this->createMock(originalClassName: ITempManager::class);
		$this->tempManager->method('getTemporaryFile')->willReturnCallback(
			fn (string $postFix = ''): string => $this->dir . '/tmp-' . uniqid() . $postFix
		);
	}//end setUp()

	/**
	 * Remove the temp dir.
	 *
	 * @return void
	 */
	protected function tearDown(): void {
		foreach (glob($this->dir . '/*') ?: [] as $file) {
			unlink($file);
		}

		rmdir($this->dir);
		parent::tearDown();
	}//end tearDown()

	/**
	 * A PNG or ICO favicon is already what core serves: its own path comes back.
	 *
	 * @return void
	 */
	public function testARasterFaviconIsHandedOnAsItIs(): void {
		$png = $this->dir . '/favicon.png';
		$image = imagecreatetruecolor(1, 1);
		imagepng($image, $png);

		$this->assertSame(expected: $png, actual: (new FaviconRasteriser(tempManager: $this->tempManager))->rasterPath(path: $png));
	}//end testARasterFaviconIsHandedOnAsItIs()

	/**
	 * An SVG favicon comes back as a temporary PNG file holding the rendered image.
	 *
	 * @return void
	 */
	public function testAnSvgFaviconComesBackAsAPngFile(): void {
		$rasteriser = new class($this->tempManager) extends FaviconRasteriser {
			/**
			 * The SVG it was asked to render.
			 *
			 * @var string
			 */
			public string $rendered = '';

			/**
			 * Stand in for Imagick.
			 *
			 * @param string $svg The SVG source.
			 *
			 * @return string|null The PNG bytes.
			 */
			protected function render(string $svg): ?string {
				$this->rendered = $svg;
				return 'png-bytes';
			}//end render()
		};

		$path = $rasteriser->rasterPath(path: $this->dir . '/favicon.svg');

		$this->assertNotNull($path);
		$this->assertStringEndsWith(suffix: '.png', string: (string)$path);
		$this->assertSame(expected: 'png-bytes', actual: file_get_contents((string)$path));
		$this->assertStringContainsString(needle: '<svg', haystack: $rasteriser->rendered);
	}//end testAnSvgFaviconComesBackAsAPngFile()

	/**
	 * An SVG that cannot be rendered gives null, so the slot is left to core rather than filled
	 * with an SVG it serves as a broken touch icon.
	 *
	 * @return void
	 */
	public function testAnSvgThatCannotBeRenderedGivesNull(): void {
		$rasteriser = new class($this->tempManager) extends FaviconRasteriser {
			/**
			 * Render nothing, as without Imagick SVG support.
			 *
			 * @param string $svg The SVG source.
			 *
			 * @return string|null Always null.
			 */
			protected function render(string $svg): ?string {
				return null;
			}//end render()
		};

		$this->assertNull(actual: $rasteriser->rasterPath(path: $this->dir . '/favicon.svg'));
	}//end testAnSvgThatCannotBeRenderedGivesNull()

	/**
	 * With Imagick and its SVG reader, the SVG is drawn as a square 512 px PNG.
	 *
	 * @return void
	 */
	public function testImagickRendersASquare512PixelPng(): void {
		if (extension_loaded('imagick') === false || count(\Imagick::queryFormats('SVG')) === 0) {
			$this->markTestSkipped('Imagick with SVG support is not available.');
		}

		$path = (new FaviconRasteriser(tempManager: $this->tempManager))->rasterPath(path: $this->dir . '/favicon.svg');

		$this->assertNotNull($path);
		$size = getimagesize((string)$path);
		$this->assertSame(expected: [FaviconRasteriser::SIZE, FaviconRasteriser::SIZE, 'image/png'], actual: [$size[0], $size[1], $size['mime']]);
	}//end testImagickRendersASquare512PixelPng()
	/**
	 * When no temporary file can be had, the rendered PNG has nowhere to go: null.
	 *
	 * @return void
	 */
	public function testNoTemporaryFileGivesNull(): void {
		$tempManager = $this->createMock(originalClassName: ITempManager::class);
		$tempManager->expects($this->once())->method('getTemporaryFile')->with('.png')->willReturn(false);
		$rasteriser = new class($tempManager) extends FaviconRasteriser {
			/**
			 * Stand in for Imagick.
			 *
			 * @param string $svg The SVG source.
			 *
			 * @return string|null The PNG bytes.
			 */
			protected function render(string $svg): ?string {
				return 'png-bytes';
			}//end render()
		};

		$this->assertNull(actual: $rasteriser->rasterPath(path: $this->dir . '/favicon.svg'));
	}//end testNoTemporaryFileGivesNull()

	/**
	 * Without the Imagick extension the real renderer gives null, so an SVG favicon is left to core.
	 *
	 * @return void
	 */
	public function testWithoutImagickAnSvgGivesNull(): void {
		if (extension_loaded('imagick') === true) {
			$this->markTestSkipped('Imagick is loaded.');
		}

		$this->tempManager = $this->createMock(originalClassName: ITempManager::class);
		$this->tempManager->expects($this->never())->method('getTemporaryFile');

		$this->assertNull(actual: (new FaviconRasteriser(tempManager: $this->tempManager))->rasterPath(path: $this->dir . '/favicon.svg'));
	}//end testWithoutImagickAnSvgGivesNull()
}//end class
