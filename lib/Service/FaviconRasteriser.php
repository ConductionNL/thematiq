<?php

/**
 * Turn a token set's favicon into an image core can serve as its touch icon.
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V.
 *
 * @category  Service
 * @package   OCA\Thematiq
 * @author    Conduction <info@conduction.nl>
 * @copyright 2026 Conduction B.V.
 * @license   EUPL-1.2 https://joinup.ec.europa.eu/collection/eupl/eupl-text-eupl-12
 * @link      https://github.com/ConductionNL/thematiq
 *
 * @spec openspec/specs/platform-properties/spec.md#requirement-the-favicon-is-a-core-image-slot-the-theming-sync-may-fill-req-tplat-003
 */

declare(strict_types=1);

namespace OCA\Thematiq\Service;

use Imagick;
use ImagickPixel;
use OCP\ITempManager;

/**
 * Core serves the uploaded favicon file as is from `/apps/theming/icon/<app>`, which the web app
 * manifest declares as a 512 px PNG, and stores it without an extension, so it goes out as
 * `application/octet-stream`. A browser sniffs a PNG from that but never an SVG, so an SVG
 * favicon is rendered to a square 512 px PNG before it reaches core.
 *
 * @spec openspec/specs/platform-properties/spec.md#requirement-the-favicon-is-a-core-image-slot-the-theming-sync-may-fill-req-tplat-003
 */
class FaviconRasteriser {

	/**
	 * The edge of the PNG, in pixels: the size the web app manifest promises.
	 */
	public const SIZE = 512;

	/**
	 * Constructor.
	 *
	 * @param ITempManager $tempManager Hands out the file the PNG is written to.
	 */
	public function __construct(
		private readonly ITempManager $tempManager,
	) {
	}//end __construct()

	/**
	 * The file core should store as the favicon.
	 *
	 * @param string $path The set's favicon on disk.
	 *
	 * @return string|null The same path for a raster image, a temporary PNG for an SVG, or null
	 *                     when the SVG cannot be rendered here (the slot is then left to core).
	 *
	 * @spec openspec/specs/platform-properties/spec.md#requirement-the-favicon-is-a-core-image-slot-the-theming-sync-may-fill-req-tplat-003
	 */
	public function rasterPath(string $path): string|null {
		$mime = mime_content_type($path);
		if ($mime === false || str_starts_with($mime, 'image/svg') === false) {
			return $path;
		}

		$png = $this->render(svg: (string)file_get_contents($path));
		if ($png === null) {
			return null;
		}

		return $this->writePng(png: $png);
	}//end rasterPath()

	/**
	 * Write PNG bytes to a temporary file.
	 *
	 * @param string $png The PNG bytes.
	 *
	 * @return string|null The temporary file's path, or null when it cannot be written.
	 */
	private function writePng(string $png): string|null {
		$target = $this->tempManager->getTemporaryFile('.png');
		if ($target === false || file_put_contents($target, $png) === false) {
			return null;
		}

		return $target;
	}//end writePng()

	/**
	 * Render an SVG to a square PNG, centred on a transparent ground.
	 *
	 * @param string $svg The SVG source.
	 *
	 * @return string|null The PNG bytes, or null without Imagick SVG support or when it fails.
	 *
	 * @spec openspec/specs/platform-properties/spec.md#requirement-the-favicon-is-a-core-image-slot-the-theming-sync-may-fill-req-tplat-003
	 */
	protected function render(string $svg): ?string {
		if (extension_loaded('imagick') === false) {
			return null;
		}

		try {
			$image = new Imagick();
			if (count($image->queryFormats('SVG')) === 0) {
				return null;
			}

			return $this->pngOf(image: $image, svg: $svg);
		} catch (\Exception $e) {
			return null;
		}
	}//end render()

	/**
	 * Draw the SVG onto the image and return its PNG bytes.
	 *
	 * @param Imagick $image The empty Imagick instance.
	 * @param string  $svg   The SVG source.
	 *
	 * @return string The PNG bytes.
	 */
	private function pngOf(Imagick $image, string $svg): string {
		$image->setBackgroundColor(new ImagickPixel('transparent'));
		// Read at a high density so a small viewBox is drawn sharp, not scaled up.
		$image->setResolution(288, 288);
		$image->readImageBlob($svg);
		$image->setImageFormat('png32');
		$image->thumbnailImage(self::SIZE, self::SIZE, true, true);

		return $image->getImageBlob();
	}//end pngOf()
}//end class
