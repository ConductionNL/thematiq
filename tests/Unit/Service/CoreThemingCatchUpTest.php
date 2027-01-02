<?php

/**
 * Unit tests for the catch-up of Nextcloud's theme after a set is written straight into app config.
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V.
 *
 * @spec openspec/changes/core-theming-catch-up/specs/first-time-setup/spec.md#requirement-a-set-written-into-app-config-reaches-nextclouds-theme
 */

declare(strict_types=1);

namespace OCA\Thematiq\Tests\Unit\Service;

use OCA\Thematiq\BackgroundJob\CoreThemingCatchUpJob;
use OCA\Thematiq\Service\ActiveTokenSetService;
use OCA\Thematiq\Service\CoreThemingFollow;
use OCA\Thematiq\Service\ScheduledCoreThemingSync;
use OCA\Thematiq\Service\ThemingAuditService;
use OCA\Thematiq\Service\TokenSetService;
use OCP\AppFramework\Utility\ITimeFactory;
use OCP\IConfig;
use PHPUnit\Framework\TestCase;

/**
 * A set written without a switch reaches Nextcloud's theme once, only while the theme follows the set.
 */
class CoreThemingCatchUpTest extends TestCase {

	/**
	 * In-memory app config.
	 *
	 * @var array<string, string>
	 */
	private array $store = [];

	/**
	 * The service over $store, its Nextcloud theme sync a double.
	 *
	 * @param ScheduledCoreThemingSync $coreSync The core theming sync double.
	 *
	 * @return ActiveTokenSetService
	 */
	private function make(ScheduledCoreThemingSync $coreSync): ActiveTokenSetService {
		$config = $this->createMock(type: IConfig::class);
		$config->method('getAppValue')->willReturnCallback(
			fn (string $app, string $key, $default = '') => ($this->store[$key] ?? $default)
		);
		$config->method('setAppValue')->willReturnCallback(
			function (string $app, string $key, $value): void {
				$this->store[$key] = $value;
			}
		);
		$tokenSets = $this->createMock(type: TokenSetService::class);
		$tokenSets->method('isValidTokenSet')->willReturn(true);
		$audit = $this->createMock(type: ThemingAuditService::class);

		return new ActiveTokenSetService(
			config: $config,
			tokenSets: $tokenSets,
			auditService: $audit,
			follow: new CoreThemingFollow(config: $config, coreSync: $coreSync, auditService: $audit)
		);
	}//end make()

	/**
	 * A set written into app config is applied once, and recorded as synced.
	 *
	 * @return void
	 */
	public function testASetWrittenIntoAppConfigIsAppliedOnce(): void {
		$this->store = ['token_set' => 'zuiddrecht', 'core_theming_follows_set' => '1'];
		$coreSync = $this->createMock(type: ScheduledCoreThemingSync::class);
		$coreSync->expects($this->once())->method('sync')->with('zuiddrecht')->willReturn(['primary_color']);
		$service = $this->make(coreSync: $coreSync);

		$this->assertSame(expected: ['primary_color'], actual: $service->catchUpNextcloud());
		$this->assertSame(expected: [], actual: $service->catchUpNextcloud());
		$this->assertSame(expected: 'zuiddrecht', actual: $this->store[CoreThemingFollow::SYNCED_KEY]);
	}//end testASetWrittenIntoAppConfigIsAppliedOnce()

	/**
	 * A switch records the synced set, so the catch-up does not apply it again.
	 *
	 * @return void
	 */
	public function testASwitchLeavesNothingToCatchUp(): void {
		$this->store = ['token_set' => 'nextcloud', 'core_theming_follows_set' => '1'];
		$coreSync = $this->createMock(type: ScheduledCoreThemingSync::class);
		$coreSync->expects($this->once())->method('sync')->with('amsterdam')->willReturn([]);
		$service = $this->make(coreSync: $coreSync);

		$service->switchTo(tokenSet: 'amsterdam');

		$this->assertSame(expected: [], actual: $service->catchUpNextcloud());
	}//end testASwitchLeavesNothingToCatchUp()

	/**
	 * Without `core_theming_follows_set`, and on a fresh instance still on Nextcloud's default, nothing is applied.
	 *
	 * @return void
	 */
	public function testNothingIsAppliedUnlessFollowingAndChanged(): void {
		$coreSync = $this->createMock(type: ScheduledCoreThemingSync::class);
		$coreSync->expects($this->never())->method('sync');

		$this->store = ['token_set' => 'zuiddrecht'];
		$this->assertSame(expected: [], actual: $this->make(coreSync: $coreSync)->catchUpNextcloud());

		$this->store = ['core_theming_follows_set' => '1'];
		$this->assertSame(expected: [], actual: $this->make(coreSync: $coreSync)->catchUpNextcloud());
	}//end testNothingIsAppliedUnlessFollowingAndChanged()

	/**
	 * Going back to Nextcloud's default after a synced set resets Nextcloud's theme.
	 *
	 * @return void
	 */
	public function testBackToTheDefaultAfterASyncIsApplied(): void {
		$this->store = ['token_set' => 'nextcloud', 'core_theming_follows_set' => '1', CoreThemingFollow::SYNCED_KEY => 'zuiddrecht'];
		$coreSync = $this->createMock(type: ScheduledCoreThemingSync::class);
		$coreSync->expects($this->once())->method('sync')->with('nextcloud')->willReturn(['primary_color']);

		$this->assertSame(expected: ['primary_color'], actual: $this->make(coreSync: $coreSync)->catchUpNextcloud());
	}//end testBackToTheDefaultAfterASyncIsApplied()

	/**
	 * A set synced before sets could name Nextcloud is applied again once, so it gets its name.
	 *
	 * @return void
	 */
	public function testASyncedSetThatNeverGotItsNameIsAppliedAgain(): void {
		$this->store = ['token_set' => 'zuiddrecht', 'core_theming_follows_set' => '1', CoreThemingFollow::SYNCED_KEY => 'zuiddrecht'];
		$coreSync = $this->createMock(type: ScheduledCoreThemingSync::class);
		$coreSync->method('nameBehind')->with('zuiddrecht')->willReturn(true);
		$coreSync->expects($this->once())->method('sync')->with('zuiddrecht')->willReturn(['name']);

		$this->assertSame(expected: ['name'], actual: $this->make(coreSync: $coreSync)->catchUpNextcloud());
	}//end testASyncedSetThatNeverGotItsNameIsAppliedAgain()

	/**
	 * A synced set whose name is already written is left alone.
	 *
	 * @return void
	 */
	public function testASyncedSetWhoseNameIsWrittenIsLeftAlone(): void {
		$this->store = ['token_set' => 'zuiddrecht', 'core_theming_follows_set' => '1', CoreThemingFollow::SYNCED_KEY => 'zuiddrecht'];
		$coreSync = $this->createMock(type: ScheduledCoreThemingSync::class);
		$coreSync->method('nameBehind')->willReturn(false);
		$coreSync->expects($this->never())->method('sync');

		$this->assertSame(expected: [], actual: $this->make(coreSync: $coreSync)->catchUpNextcloud());
	}//end testASyncedSetWhoseNameIsWrittenIsLeftAlone()

	/**
	 * The job runs the catch-up.
	 *
	 * @return void
	 */
	public function testTheJobRunsTheCatchUp(): void {
		$service = $this->createMock(type: ActiveTokenSetService::class);
		$service->expects($this->once())->method('catchUpNextcloud')->willReturn([]);
		$job = new CoreThemingCatchUpJob(time: $this->createMock(type: ITimeFactory::class), activeSet: $service);

		(new \ReflectionMethod($job, 'run'))->invoke($job, null);
	}//end testTheJobRunsTheCatchUp()
}//end class
