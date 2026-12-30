<?php

/**
 * AdminSetting: the admin settings class that delegated admin rights name
 *
 * Controllers name it in their AuthorizedAdminSetting attributes through this
 * constant, so they do not depend on the Settings component to grant access.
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
 * The class name of Thematiq's admin settings page.
 *
 * Nextcloud compares an AuthorizedAdminSetting argument with the settings
 * classes delegated to a group as a string, so this name grants exactly what
 * Settings\Admin::class grants. AdminSettingTest keeps the two equal.
 *
 * @category Kernel
 * @package  OCA\Thematiq\Kernel\Contracts
 * @author   Conduction b.v. <info@conduction.nl>
 * @license  EUPL-1.2 https://joinup.ec.europa.eu/collection/eupl/eupl-text-eupl-12
 * @link     https://github.com/ConductionNL/thematiq
 *
 * @spec exclude Structural contract, no functional requirement.
 */
final class AdminSetting {

	/**
	 * The fully qualified name of OCA\Thematiq\Settings\Admin.
	 *
	 * @var string
	 */
	public const CLASS_NAME = 'OCA\\Thematiq\\Settings\\Admin';
}//end class
