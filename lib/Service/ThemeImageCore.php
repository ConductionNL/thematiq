<?php

/**
 * Hands one image to Nextcloud core's image manager.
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

use OCA\Theming\ImageManager;
use OCA\Theming\ThemingDefaults;

/**
 * Gives core an image and records its mime type.
 *
 * @spec openspec/specs/theming-sync/spec.md
 */
final class ThemeImageCore {
	/**
	 * Constructor.
	 *
	 * @param ImageManager    $imageManager    Core's image manager.
	 * @param ThemingDefaults $themingDefaults Core's theming values.
	 */
	public function __construct(
		private ImageManager $imageManager,
		private ThemingDefaults $themingDefaults,
	) {
	}//end __construct()

	/**
	 * Give core an image. Core refuses one it cannot take (an SVG favicon when Imagick has no SVG
	 * support): that slot keeps what it has, and the other slots and the set go on.
	 *
	 * @param string $imageKey The image slot.
	 * @param string $tmpFile  The image file.
	 *
	 * @return bool True when core took the image.
	 *
	 * @spec openspec/specs/theming-sync/spec.md
	 */
	public function store(string $imageKey, string $tmpFile): bool {
		try {
			$mime = $this->imageManager->updateImage(key: $imageKey, tmpFile: $tmpFile);
		} catch (\Exception $e) {
			return false;
		}

		$this->themingDefaults->set(setting: $imageKey . 'Mime', value: $mime);

		return true;
	}//end store()
}//end class
