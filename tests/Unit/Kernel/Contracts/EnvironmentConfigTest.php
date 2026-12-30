<?php

/**
 * Unit tests for EnvironmentConfig, the environment key and command that code outside AppInfo reads.
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V.
 *
 * @spec openspec/specs/environment-marker/spec.md
 */

declare(strict_types=1);

namespace OCA\Thematiq\Tests\Unit\Kernel\Contracts;

use OCA\Thematiq\AppInfo\Application;
use OCA\Thematiq\Kernel\Contracts\EnvironmentConfig;
use OCA\Thematiq\Service\EnvironmentMarkerService;
use PHPUnit\Framework\TestCase;

/**
 * The environment key and command have one value under every name that exposes them.
 */
class EnvironmentConfigTest extends TestCase {

	/**
	 * The contract holds the config.php key the spec names.
	 *
	 * @return void
	 */
	public function testTheConfigKeyIsThematiqEnvironment(): void {
		$this->assertSame(expected: 'thematiq.environment', actual: EnvironmentConfig::CONFIG_KEY);
	}

	/**
	 * The occ command sets that same key.
	 *
	 * @return void
	 */
	public function testTheOccCommandSetsTheConfigKey(): void {
		$this->assertSame(
			expected: 'occ config:system:set ' . EnvironmentConfig::CONFIG_KEY . ' --value=<environment>',
			actual: EnvironmentConfig::OCC_SET_COMMAND
		);
	}

	/**
	 * Application and the marker service give the same values, so code that still names them keeps working.
	 *
	 * @return void
	 */
	public function testApplicationAndTheMarkerServiceNameTheSameValues(): void {
		$this->assertSame(expected: EnvironmentConfig::CONFIG_KEY, actual: Application::ENVIRONMENT_CONFIG_KEY);
		$this->assertSame(expected: EnvironmentConfig::OCC_SET_COMMAND, actual: Application::ENVIRONMENT_OCC_COMMAND);
		$this->assertSame(expected: EnvironmentConfig::CONFIG_KEY, actual: EnvironmentMarkerService::CONFIG_KEY);
		$this->assertSame(expected: EnvironmentConfig::OCC_SET_COMMAND, actual: EnvironmentMarkerService::OCC_SET_COMMAND);
	}
}//end class
