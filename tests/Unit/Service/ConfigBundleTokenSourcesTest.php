<?php

/**
 * Unit tests for ConfigBundleTokenSources: which token set ids a bundle accepts.
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V.
 *
 * @category Test
 * @package  OCA\Thematiq\Tests\Unit\Service
 *
 * @author    Conduction Development Team <dev@conduction.nl>
 * @copyright 2026 Conduction B.V.
 * @license   EUPL-1.2 https://joinup.ec.europa.eu/collection/eupl/eupl-text-eupl-12
 *
 * @link https://conduction.nl
 *
 * @spec openspec/specs/config-portability/spec.md
 */

declare(strict_types=1);

namespace OCA\Thematiq\Tests\Unit\Service;

use OCA\Thematiq\Service\ConfigBundleTokenSources;
use OCA\Thematiq\Service\CssParserService;
use OCA\Thematiq\Service\CustomOverridesService;
use OCA\Thematiq\Service\ScheduledSwitchStore;
use OCA\Thematiq\Service\TokenSetService;
use PHPUnit\Framework\TestCase;

/**
 * Tests the check that a token set id is bundled or installed.
 */
class ConfigBundleTokenSourcesTest extends TestCase {
	/**
	 * Build the sources around a token set service that knows the given installed ids.
	 *
	 * @param array<int, string> $installed The ids the installation knows.
	 *
	 * @return ConfigBundleTokenSources
	 */
	private function sources(array $installed): ConfigBundleTokenSources {
		$tokenSets = $this->createMock(type: TokenSetService::class);
		$tokenSets->method('isValidTokenSet')->willReturnCallback(
			fn (string $id): bool => in_array($id, $installed, true)
		);

		return new ConfigBundleTokenSources(
			tokenSetService: $tokenSets,
			overridesService: $this->createMock(type: CustomOverridesService::class),
			scheduledSwitches: $this->createMock(type: ScheduledSwitchStore::class),
			cssParser: $this->createMock(type: CssParserService::class),
		);
	}//end sources()

	/**
	 * An id carried by the bundle's own custom sets passes even when it is not installed.
	 *
	 * @return void
	 */
	public function testBundledIdIsAccepted(): void {
		$check = $this->sources(installed: [])->bundledOrInstalled(resolved: ['customTokenSets' => [['id' => 'mine']]]);

		$this->assertTrue(condition: $check('mine'));
	}//end testBundledIdIsAccepted()

	/**
	 * An installed id passes, an unknown one does not.
	 *
	 * @return void
	 */
	public function testInstalledPassesAndUnknownFails(): void {
		$check = $this->sources(installed: ['baarn'])->bundledOrInstalled(resolved: ['customTokenSets' => [['id' => 'mine']]]);

		$this->assertTrue(condition: $check('baarn'));
		$this->assertFalse(condition: $check('ghost'));
	}//end testInstalledPassesAndUnknownFails()

	/**
	 * A bundle without custom sets falls back to the installed check alone.
	 *
	 * @return void
	 */
	public function testMissingCustomSetsKey(): void {
		$check = $this->sources(installed: ['baarn'])->bundledOrInstalled(resolved: []);

		$this->assertTrue(condition: $check('baarn'));
		$this->assertFalse(condition: $check('mine'));
	}//end testMissingCustomSetsKey()
}//end class
