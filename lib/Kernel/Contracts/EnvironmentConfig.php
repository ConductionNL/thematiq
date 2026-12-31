<?php

/**
 * EnvironmentConfig: where the server's OTAP environment is declared
 *
 * Code outside AppInfo reads the config key and the occ command here, so it
 * does not depend on the app's bootstrap class to know them.
 *
 * @category  Kernel
 * @package   OCA\Thematiq\Kernel\Contracts
 * @author    Conduction b.v. <info@conduction.nl>
 * @copyright 2026 Conduction B.V.
 * @license   EUPL-1.2 https://joinup.ec.europa.eu/collection/eupl/eupl-text-eupl-12
 * @version   GIT: <git_id>
 * @link      https://github.com/ConductionNL/thematiq
 *
 * SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>
 * SPDX-License-Identifier: EUPL-1.2
 */

declare(strict_types=1);

namespace OCA\Thematiq\Kernel\Contracts;

/**
 * The config.php key that declares the environment, and the command that sets it.
 *
 * Application::ENVIRONMENT_CONFIG_KEY and ::ENVIRONMENT_OCC_COMMAND refer to
 * these constants, so both names give the same value.
 *
 * @category Kernel
 * @package  OCA\Thematiq\Kernel\Contracts
 * @author   Conduction b.v. <info@conduction.nl>
 * @license  EUPL-1.2 https://joinup.ec.europa.eu/collection/eupl/eupl-text-eupl-12
 * @link     https://github.com/ConductionNL/thematiq
 *
 * @spec openspec/specs/environment-marker/spec.md
 */
final class EnvironmentConfig {

	/**
	 * The config.php key that declares the server's OTAP environment.
	 *
	 * @var string
	 */
	public const CONFIG_KEY = 'thematiq.environment';

	/**
	 * The command an administrator runs to declare the environment.
	 *
	 * @var string
	 */
	public const OCC_SET_COMMAND = 'occ config:system:set thematiq.environment --value=<environment>';
}//end class
