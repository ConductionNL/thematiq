<?php

/**
 * Finds the file core reads a theme image from.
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

/**
 * The path core reads one image slot from.
 *
 * @spec openspec/specs/theming-sync/spec.md
 */
final class ThemeImagePath {
	/**
	 * Constructor.
	 *
	 * @param RuntimeFileLocator $files    Where theme files are found.
	 * @param FaviconRasteriser  $favicons Renders an SVG favicon to a PNG.
	 */
	public function __construct(
		private RuntimeFileLocator $files,
		private FaviconRasteriser $favicons,
	) {
	}//end __construct()

	/**
	 * The path core reads an image from. A shipped image has one; a captured or uploaded one lives
	 * in app data and is handed over as a temporary copy. An SVG favicon is rendered to a PNG.
	 *
	 * @param string $imageKey The image slot.
	 * @param string $name     The image name.
	 *
	 * @return string|null The path, or null when there is none.
	 *
	 * @spec openspec/specs/theming-sync/spec.md
	 */
	public function forSlot(string $imageKey, string $name): string|null {
		$fullPath = $this->files->localPath(name: $name);
		if ($fullPath !== null && $imageKey === 'favicon') {
			$fullPath = $this->favicons->rasterPath(path: $fullPath);
		}

		return $fullPath;
	}//end forSlot()
}//end class
