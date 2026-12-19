<?php

/**
 * Unit tests for the licence gate trait.
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V.
 */

declare(strict_types=1);

namespace OCA\Thematiq\Tests\Unit\Service;

use OCA\Thematiq\Service\ProvidesLicenceGate;
use OCA\Thematiq\Service\RestrictedSetGate;
use OCP\IConfig;
use PHPUnit\Framework\TestCase;

/**
 * The gate is built once from the host's config and app path.
 */
class ProvidesLicenceGateTest extends TestCase {

	/**
	 * The same gate is returned on every call.
	 *
	 * @return void
	 */
	public function testGateIsBuiltOnce(): void {
		$config = $this->createMock(IConfig::class);
		$host = new class($config) {
			use ProvidesLicenceGate;

			/**
			 * Count of config reads.
			 *
			 * @var int
			 */
			public int $configReads = 0;

			/**
			 * Hold the config.
			 *
			 * @param IConfig $config The config.
			 */
			public function __construct(
				private IConfig $config,
			) {
			}

			/**
			 * The app path.
			 *
			 * @return string
			 */
			public function getAppPath(): string {
				return '/tmp/thematiq-app';
			}

			/**
			 * The config, counting reads.
			 *
			 * @return IConfig
			 */
			protected function licenceConfig(): IConfig {
				$this->configReads++;
				return $this->config;
			}
		};

		$gate = $host->licenceGate();
		self::assertInstanceOf(RestrictedSetGate::class, $gate);
		self::assertSame($gate, $host->licenceGate());
		self::assertSame(1, $host->configReads);
	}//end testGateIsBuiltOnce()
}//end class
