<?php

/**
 * Unit tests for the config.php switches of a configuration source.
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V.
 *
 * @spec openspec/specs/theme-as-code/spec.md
 */

declare(strict_types=1);

namespace OCA\Thematiq\Tests\Unit\Service;

use OCA\Thematiq\Service\ConfigSourceService;
use OCA\Thematiq\Service\ConfigSourceSwitch;
use OCP\IConfig;
use PHPUnit\Framework\TestCase;

/**
 * A source path is set when config.php names one; the lock holds only with a source.
 */
class ConfigSourceSwitchTest extends TestCase {

	/**
	 * A switch over config.php values.
	 *
	 * @param string $source The configured source path.
	 * @param bool   $lock   The configured lock flag.
	 *
	 * @return ConfigSourceSwitch
	 */
	private function switchFor(string $source, bool $lock): ConfigSourceSwitch {
		$config = $this->createStub(type: IConfig::class);
		$config->method('getSystemValueString')->willReturnMap(
			[[ConfigSourceService::SOURCE_KEY, '', $source]]
		);
		$config->method('getSystemValueBool')->willReturnMap(
			[[ConfigSourceService::LOCK_KEY, false, $lock]]
		);

		return new ConfigSourceSwitch(config: $config);
	}//end switchFor()

	/**
	 * The path comes back trimmed.
	 *
	 * @return void
	 */
	public function testSourcePathIsTrimmed(): void {
		$this->assertSame(
			expected: '/etc/thematiq/bundle.json',
			actual: $this->switchFor(source: "  /etc/thematiq/bundle.json\n", lock: false)->sourcePath()
		);
	}//end testSourcePathIsTrimmed()

	/**
	 * An empty or blank value is no source.
	 *
	 * @return void
	 */
	public function testBlankSourceIsNoSource(): void {
		$this->assertNull(actual: $this->switchFor(source: '', lock: true)->sourcePath());
		$this->assertNull(actual: $this->switchFor(source: '   ', lock: true)->sourcePath());
	}//end testBlankSourceIsNoSource()

	/**
	 * The lock holds only when a source is set and the lock flag is on.
	 *
	 * @return void
	 */
	public function testLockNeedsASourceAndTheFlag(): void {
		$this->assertTrue(condition: $this->switchFor(source: '/etc/b.json', lock: true)->isLocked());
		$this->assertFalse(condition: $this->switchFor(source: '/etc/b.json', lock: false)->isLocked());
		$this->assertFalse(condition: $this->switchFor(source: ' ', lock: true)->isLocked());
	}//end testLockNeedsASourceAndTheFlag()
}//end class
