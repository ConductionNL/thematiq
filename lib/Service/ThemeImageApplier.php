<?php

/**
 * Hands theme images to Nextcloud core's image manager.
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
 * @spec openspec/specs/theming-sync/spec.md
 */

declare(strict_types=1);

namespace OCA\Thematiq\Service;

use OCA\Thematiq\Service\RuntimeFile\RuntimeFileLocator;
use OCA\Theming\ImageManager;
use OCA\Theming\ThemingDefaults;

/**
 * Applies one image slot of a theme to core's theming.
 *
 * @spec openspec/specs/theming-sync/spec.md
 */
final class ThemeImageApplier {
	/**
	 * Constructor.
	 *
	 * @param RuntimeFileLocator $files           Where theme files are found.
	 * @param FaviconRasteriser  $favicons        Renders an SVG favicon to a PNG.
	 * @param ImageManager       $imageManager    Core's image manager.
	 * @param ThemingDefaults    $themingDefaults Core's theming values.
	 */
	public function __construct(
		private RuntimeFileLocator $files,
		private FaviconRasteriser $favicons,
		private ImageManager $imageManager,
		private ThemingDefaults $themingDefaults,
	) {
	}//end __construct()

	/**
	 * Hand one requested image slot to core.
	 *
	 * @param array  $params   The request parameters.
	 * @param string $imageKey The image slot.
	 *
	 * @return bool True when the slot was updated.
	 */
	public function apply(array $params, string $imageKey): bool {
		if (isset($params[$imageKey]) === false || $params[$imageKey] === '') {
			return false;
		}

		$fullPath = $this->corePath(imageKey: $imageKey, name: (string)$params[$imageKey]);
		if ($fullPath === null) {
			return false;
		}

		return $this->storeImage(imageKey: $imageKey, tmpFile: $fullPath);
	}//end apply()

	/**
	 * The path core reads an image from. A shipped image has one; a captured or uploaded one lives
	 * in app data and is handed over as a temporary copy. An SVG favicon is rendered to a PNG.
	 *
	 * @param string $imageKey The image slot.
	 * @param string $name     The image name.
	 *
	 * @return string|null The path, or null when there is none.
	 */
	private function corePath(string $imageKey, string $name): string|null {
		$fullPath = $this->files->localPath(name: $name);
		if ($fullPath !== null && $imageKey === 'favicon') {
			$fullPath = $this->favicons->rasterPath(path: $fullPath);
		}

		return $fullPath;
	}//end corePath()

	/**
	 * Give core an image. Core refuses one it cannot take (an SVG favicon when Imagick has no SVG
	 * support): that slot keeps what it has, and the other slots and the set go on.
	 *
	 * @param string $imageKey The image slot.
	 * @param string $tmpFile  The image file.
	 *
	 * @return bool True when core took the image.
	 */
	private function storeImage(string $imageKey, string $tmpFile): bool {
		try {
			$mime = $this->imageManager->updateImage(key: $imageKey, tmpFile: $tmpFile);
		} catch (\Exception $e) {
			return false;
		}

		$this->themingDefaults->set(setting: $imageKey . 'Mime', value: $mime);

		return true;
	}//end storeImage()
}//end class
