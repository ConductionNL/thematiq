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

/**
 * Applies one image slot of a theme to core's theming.
 *
 * @spec openspec/specs/theming-sync/spec.md
 */
final class ThemeImageApplier {
	/**
	 * Constructor.
	 *
	 * @param ThemeImagePath $paths Where core reads each image from.
	 * @param ThemeImageCore $core  Hands an image to core.
	 */
	public function __construct(
		private ThemeImagePath $paths,
		private ThemeImageCore $core,
	) {
	}//end __construct()

	/**
	 * Hand one requested image slot to core.
	 *
	 * @param array  $params   The request parameters.
	 * @param string $imageKey The image slot.
	 *
	 * @return bool True when the slot was updated.
	 *
	 * @spec openspec/specs/theming-sync/spec.md
	 */
	public function apply(array $params, string $imageKey): bool {
		if (isset($params[$imageKey]) === false || $params[$imageKey] === '') {
			return false;
		}

		$fullPath = $this->paths->forSlot(imageKey: $imageKey, name: (string)$params[$imageKey]);
		if ($fullPath === null) {
			return false;
		}

		return $this->core->store(imageKey: $imageKey, tmpFile: $fullPath);
	}//end apply()
}//end class
