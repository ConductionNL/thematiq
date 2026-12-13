<?php

/**
 * Thematiq declarative configuration source: the config.php switches.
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
 * @spec openspec/specs/theme-as-code/spec.md
 */

declare(strict_types=1);

namespace OCA\Thematiq\Service;

use OCP\IConfig;

/**
 * Whether a configuration source is set and whether it locks the settings.
 *
 * Read from config.php only. Kept apart from {@see ConfigSourceService} so
 * the lock middleware, which runs on every thematiq request, does not build
 * the whole apply graph (bundle reader, converter, fonts, overrides) just to
 * read two config.php keys.
 *
 * @spec openspec/specs/theme-as-code/spec.md
 */
final class ConfigSourceSwitch {
	/**
	 * Constructor.
	 *
	 * @param IConfig $config The system config.
	 */
	public function __construct(
		private readonly IConfig $config,
	) {
	}//end __construct()

	/**
	 * The configured package path, or null when no source is set.
	 *
	 * @return string|null The path.
	 *
	 * @spec openspec/specs/theme-as-code/spec.md
	 */
	public function sourcePath(): ?string {
		$path = trim($this->config->getSystemValueString(ConfigSourceService::SOURCE_KEY, ''));
		if ($path === '') {
			return null;
		}

		return $path;
	}//end sourcePath()

	/**
	 * Whether web changes to the configuration are refused.
	 *
	 * @return bool True when a source is set and the lock is on.
	 *
	 * @spec openspec/specs/theme-as-code/spec.md
	 */
	public function isLocked(): bool {
		return ($this->sourcePath() !== null && $this->config->getSystemValueBool(ConfigSourceService::LOCK_KEY, false) === true);
	}//end isLocked()
}//end class
