<?php

/**
 * CoreThemingFollow keeps the follow switch and applies sets to the Nextcloud theme.
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V.
 *
 * @category  Test
 * @package   OCA\Thematiq\Tests\Unit
 * @author    Conduction <info@conduction.nl>
 * @copyright 2026 Conduction B.V.
 * @license   EUPL-1.2 https://joinup.ec.europa.eu/collection/eupl/eupl-text-eupl-12
 * @link      https://github.com/ConductionNL/thematiq
 *
 * @spec openspec/specs/first-time-setup/spec.md
 */

declare(strict_types=1);

namespace OCA\Thematiq\Tests\Unit\Service;

use OCA\Thematiq\Service\ActiveTokenSetService;
use OCA\Thematiq\Service\CoreThemingFollow;
use OCA\Thematiq\Service\ScheduledCoreThemingSync;
use OCA\Thematiq\Service\ThemingAuditService;
use OCP\IConfig;
use PHPUnit\Framework\TestCase;

/**
 * The switch is stored as '0' or '1', and a set reaches Nextcloud's theme only while it follows.
 */
class CoreThemingFollowTest extends TestCase {

	/**
	 * App values by key, standing in for the configuration.
	 *
	 * @var array<string, string>
	 */
	private array $values = [];

	/**
	 * Sets handed to the Nextcloud theme sync, in order.
	 *
	 * @var array<int, string>
	 */
	private array $synced = [];

	/**
	 * Audit actions logged, in order.
	 *
	 * @var array<int, string>
	 */
	private array $audited = [];

	/**
	 * Build the service; the sync applies one value for every set but the default.
	 *
	 * @return CoreThemingFollow
	 */
	private function service(): CoreThemingFollow {
		$config = $this->createStub(IConfig::class);
		$config->method('getAppValue')->willReturnCallback(
			fn (string $app, string $key, string $default = ''): string => ($this->values[$key] ?? $default)
		);
		$config->method('setAppValue')->willReturnCallback(
			function (string $app, string $key, string $value): void {
				$this->values[$key] = $value;
			}
		);

		$sync = $this->createStub(ScheduledCoreThemingSync::class);
		$sync->method('sync')->willReturnCallback(
			function (string $tokenSetId): array {
				$this->synced[] = $tokenSetId;
				return ['primary_color'];
			}
		);

		$audit = $this->createStub(ThemingAuditService::class);
		$audit->method('log')->willReturnCallback(
			function (string $action, array $context = []): void {
				$this->audited[] = $action;
			}
		);

		return new CoreThemingFollow($config, $sync, $audit);
	}//end service()

	/**
	 * The switch reads as on only for the stored '1'.
	 *
	 * @return void
	 */
	public function testFollowsOnlyForOne(): void {
		$service = $this->service();
		$this->assertFalse($service->follows());

		$this->values[CoreThemingFollow::KEY] = '1';
		$this->assertTrue($service->follows());

		$this->values[CoreThemingFollow::KEY] = 'yes';
		$this->assertFalse($service->follows());
	}//end testFollowsOnlyForOne()

	/**
	 * Switching on stores '1', audits the change once and applies the active set.
	 *
	 * @spec openspec/specs/first-time-setup/spec.md#scenario-turning-the-switch-on-brings-the-set-to-nextcloud
	 *
	 * @return void
	 * @spec openspec/specs/first-time-setup/spec.md#scenario-the-sets-logo-colours-and-favicon-reach-nextcloud
	 */
	public function testSetFollowsOnAppliesActiveSet(): void {
		$service = $this->service();

		$applied = $service->setFollows(true, 'some-set');

		$this->assertSame('1', $this->values[CoreThemingFollow::KEY]);
		$this->assertSame(['primary_color'], $applied);
		$this->assertSame(['some-set'], $this->synced);
		$this->assertSame(['toggle_changed', 'theming_sync_applied'], $this->audited);

		$this->audited = [];
		$service->setFollows(true, ActiveTokenSetService::DEFAULT_SET);
		$this->assertSame([], $this->audited);
	}//end testSetFollowsOnAppliesActiveSet()

	/**
	 * Switching off, or switching on over the default set, applies nothing.
	 *
	 * @return void
	 */
	public function testSetFollowsOffOrDefaultAppliesNothing(): void {
		$service = $this->service();

		$this->assertSame([], $service->setFollows(false, 'some-set'));
		$this->assertSame('0', $this->values[CoreThemingFollow::KEY]);
		$this->assertSame([], $service->setFollows(true, ActiveTokenSetService::DEFAULT_SET));
		$this->assertSame([], $this->synced);
	}//end testSetFollowsOffOrDefaultAppliesNothing()

	/**
	 * A switch of set reaches the theme only while it follows, and records the set synced. The
	 * switch is applied by the service itself, so no theming sync dialog is involved.
	 *
	 * @spec openspec/specs/first-time-setup/spec.md#scenario-a-change-of-set-follows-without-the-dialog
	 *
	 * @return void
	 * @spec openspec/specs/first-time-setup/spec.md#scenario-a-later-change-of-set-follows
	 */
	public function testAfterSwitchAppliesOnlyWhileFollowing(): void {
		$service = $this->service();

		$service->afterSwitch('set-a', []);
		$this->assertSame([], $this->synced);

		$this->values[CoreThemingFollow::KEY] = '1';
		$service->afterSwitch('set-b', ['actor' => 'admin']);

		$this->assertSame(['set-b'], $this->synced);
		$this->assertSame('set-b', $this->values[CoreThemingFollow::SYNCED_KEY]);
	}//end testAfterSwitchAppliesOnlyWhileFollowing()

	/**
	 * Catch-up applies a set written straight into app config, and nothing when it is in line.
	 *
	 * @return void
	 */
	public function testCatchUp(): void {
		$service = $this->service();
		$this->assertSame([], $service->catchUp('set-a'));

		$this->values[CoreThemingFollow::KEY] = '1';
		$this->assertSame([], $service->catchUp(ActiveTokenSetService::DEFAULT_SET));

		$this->assertSame(['primary_color'], $service->catchUp('set-a'));
		$this->assertSame([], $service->catchUp('set-a'));
		$this->assertSame(['set-a'], $this->synced);
	}//end testCatchUp()
}//end class
