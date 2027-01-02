<?php

/**
 * SPDX-FileCopyrightText: 2026 Conduction B.V.
 * SPDX-License-Identifier: EUPL-1.2
 */

declare(strict_types=1);

namespace OCA\Thematiq\Tests\Unit\Service;

use OCA\Thematiq\Service\ActiveTokenSetService;
use OCA\Thematiq\Service\BrandingCaptureService;
use OCA\Thematiq\Service\ScheduledCoreThemingSync;
use OCA\Thematiq\Service\ThemingService;
use OCA\Thematiq\Service\TokenSetService;
use OCP\IConfig;
use PHPUnit\Framework\MockObject\MockObject;
use PHPUnit\Framework\TestCase;

/**
 * The sync gives back an image slot an earlier set filled and the new set does not.
 *
 * @spec openspec/specs/platform-properties/spec.md#requirement-the-favicon-is-a-core-image-slot-the-theming-sync-may-fill-req-tplat-003
 */
class ScheduledCoreThemingSyncTest extends TestCase {

	/**
	 * The app values, by key.
	 *
	 * @var array<string, string>
	 */
	private array $store = [];

	/**
	 * The theming service double.
	 *
	 * @var ThemingService&MockObject
	 */
	private ThemingService&MockObject $theming;

	/**
	 * A sync over a set with only a logo and a primary colour.
	 *
	 * @return ScheduledCoreThemingSync The sync.
	 */
	private function make(): ScheduledCoreThemingSync {
		$config = $this->createMock(type: IConfig::class);
		$config->method('getAppValue')->willReturnCallback(
			fn (string $app, string $key, $default = '') => ($this->store[$key] ?? $default)
		);
		$config->method('setAppValue')->willReturnCallback(
			function (string $app, string $key, $value): void {
				$this->store[$key] = (string)$value;
			}
		);
		$config->method('deleteAppValue')->willReturnCallback(
			function (string $app, string $key): void {
				unset($this->store[$key]);
			}
		);

		$tokenSets = $this->createMock(type: TokenSetService::class);
		$tokenSets->method('getAvailableTokenSets')->willReturn(
			[
				['id' => 'amsterdam', 'theming' => ['primary_color' => '#004699', 'logo' => 'img/logos/amsterdam.svg']],
				['id' => 'zuiddrecht', 'theming' => ['primary_color' => '#3669A5', 'logo' => 'img/logos/zuiddrecht.svg', 'name' => 'Gemeente Zuiddrecht']],
			]
		);

		$this->theming = $this->createMock(type: ThemingService::class);
		$this->theming->method('validateColors')->willReturn(null);
		$this->theming->method('validateImagePaths')->willReturn(null);
		$this->theming->method('applyImages')->willReturn(['logo']);
		$this->theming->method('applyColors')->willReturn(['primary_color']);
		$this->theming->method('applyName')->willReturn(true);

		return new ScheduledCoreThemingSync(
			themingService: $this->theming,
			tokenSets: $tokenSets,
			config: $config,
			branding: $this->createMock(type: BrandingCaptureService::class)
		);
	}//end make()

	/**
	 * The previous set's favicon, synced by thematiq, goes back to Nextcloud's own.
	 *
	 * @return void
	 */
	public function testASlotTheNewSetDoesNotFillIsGivenBack(): void {
		$this->store = ['synced_favicon' => 'img/logos/zuiddrecht-emblem.svg', 'synced_logo' => 'img/logos/zuiddrecht.svg'];
		$sync = $this->make();
		$this->theming->expects($this->once())->method('undoImage')->with('favicon');

		$written = $sync->sync(tokenSetId: 'amsterdam');

		$this->assertSame(expected: ['primary_color', 'logo', 'favicon'], actual: $written);
		$this->assertArrayNotHasKey(key: 'synced_favicon', array: $this->store);
		$this->assertSame(expected: 'img/logos/amsterdam.svg', actual: $this->store['synced_logo']);
	}//end testASlotTheNewSetDoesNotFillIsGivenBack()

	/**
	 * A slot thematiq never filled (an administrator's own upload) stays.
	 *
	 * @return void
	 */
	public function testASlotThematiqNeverFilledStays(): void {
		$this->store = [];
		$sync = $this->make();
		$this->theming->expects($this->never())->method('undoImage');

		$this->assertSame(expected: ['primary_color', 'logo'], actual: $sync->sync(tokenSetId: 'amsterdam'));
	}//end testASlotThematiqNeverFilledStays()

	/**
	 * A favicon an administrator uploaded in core stays when the sync gives another slot back.
	 *
	 * @return void
	 */
	public function testAFaviconUploadedInCoreStaysWhileAnotherSlotIsGivenBack(): void {
		$this->store = ['synced_logoheader' => 'img/logos/zuiddrecht-header.svg'];
		$sync = $this->make();
		$this->theming->expects($this->once())->method('undoImage')->with('logoheader');

		$written = $sync->sync(tokenSetId: 'amsterdam');

		$this->assertSame(expected: ['primary_color', 'logo', 'logoheader'], actual: $written);
		$this->assertArrayNotHasKey(key: 'synced_logoheader', array: $this->store);
		$this->assertArrayNotHasKey(key: 'synced_favicon', array: $this->store);
	}//end testAFaviconUploadedInCoreStaysWhileAnotherSlotIsGivenBack()
	/**
	 * Switching to Nextcloud's own set resets core theming and forgets every slot thematiq synced.
	 *
	 * @return void
	 */
	public function testTheDefaultSetResetsAndForgetsSyncedSlots(): void {
		$this->store = ['synced_logo' => 'img/logos/a.svg', 'synced_favicon' => 'img/logos/b.svg', 'synced_background' => 'x', 'synced_logoheader' => 'y', 'other' => 'kept'];
		$sync = $this->make();
		$this->theming->expects($this->once())->method('resetToDefaults')->willReturn(['primary_color', 'logo']);
		$this->theming->expects($this->never())->method('applyColors');

		$this->assertSame(expected: ['primary_color', 'logo'], actual: $sync->sync(tokenSetId: ActiveTokenSetService::DEFAULT_SET));
		$this->assertSame(expected: ['other' => 'kept'], actual: $this->store);
	}//end testTheDefaultSetResetsAndForgetsSyncedSlots()

	/**
	 * A set that carries a name writes it into core theming and records that thematiq wrote it.
	 *
	 * @return void
	 *
	 * @spec openspec/changes/core-theming-name/specs/theming-sync/spec.md#requirement-a-set-may-give-nextcloud-its-name
	 */
	public function testTheSetsNameIsWrittenAndRecorded(): void {
		$this->store = [];
		$sync = $this->make();
		$this->theming->expects($this->once())->method('applyName')->with('Gemeente Zuiddrecht');
		$this->theming->expects($this->never())->method('undoName');

		$this->assertSame(expected: ['primary_color', 'logo', 'name'], actual: $sync->sync(tokenSetId: 'zuiddrecht'));
		$this->assertSame(expected: 'Gemeente Zuiddrecht', actual: $this->store[ScheduledCoreThemingSync::SYNCED_NAME_KEY]);
	}//end testTheSetsNameIsWrittenAndRecorded()

	/**
	 * A set without a name gives back the name an earlier set wrote.
	 *
	 * @return void
	 *
	 * @spec openspec/changes/core-theming-name/specs/theming-sync/spec.md#requirement-a-set-may-give-nextcloud-its-name
	 */
	public function testASetWithoutANameGivesBackTheNameThematiqWrote(): void {
		$this->store = [ScheduledCoreThemingSync::SYNCED_NAME_KEY => 'Gemeente Zuiddrecht'];
		$sync = $this->make();
		$this->theming->expects($this->once())->method('undoName');

		$this->assertSame(expected: ['primary_color', 'logo', 'name'], actual: $sync->sync(tokenSetId: 'amsterdam'));
		$this->assertArrayNotHasKey(key: ScheduledCoreThemingSync::SYNCED_NAME_KEY, array: $this->store);
	}//end testASetWithoutANameGivesBackTheNameThematiqWrote()

	/**
	 * A name thematiq never wrote (an administrator's own) stays.
	 *
	 * @return void
	 *
	 * @spec openspec/changes/core-theming-name/specs/theming-sync/spec.md#requirement-a-set-may-give-nextcloud-its-name
	 */
	public function testANameThematiqNeverWroteStays(): void {
		$this->store = [];
		$sync = $this->make();
		$this->theming->expects($this->never())->method('undoName');

		$this->assertSame(expected: ['primary_color', 'logo'], actual: $sync->sync(tokenSetId: 'amsterdam'));
	}//end testANameThematiqNeverWroteStays()

	/**
	 * Nextcloud's own set gives back the name thematiq wrote, with the rest of core theming.
	 *
	 * @return void
	 *
	 * @spec openspec/changes/core-theming-name/specs/theming-sync/spec.md#requirement-a-set-may-give-nextcloud-its-name
	 */
	public function testTheDefaultSetGivesBackTheSyncedName(): void {
		$this->store = [ScheduledCoreThemingSync::SYNCED_NAME_KEY => 'Gemeente Zuiddrecht'];
		$sync = $this->make();
		$this->theming->method('resetToDefaults')->willReturn(['primary_color']);
		$this->theming->expects($this->once())->method('undoName');

		$this->assertSame(expected: ['primary_color', 'name'], actual: $sync->sync(tokenSetId: ActiveTokenSetService::DEFAULT_SET));
		$this->assertSame(expected: [], actual: $this->store);
	}//end testTheDefaultSetGivesBackTheSyncedName()

	/**
	 * A set that declares a name is behind until that name was written into Nextcloud.
	 *
	 * @return void
	 */
	public function testASetIsBehindUntilItsNameWasWritten(): void {
		$sync = $this->make();

		$this->assertTrue(condition: $sync->nameBehind(tokenSetId: 'zuiddrecht'));

		$sync->sync(tokenSetId: 'zuiddrecht');

		$this->assertFalse(condition: $sync->nameBehind(tokenSetId: 'zuiddrecht'));
	}//end testASetIsBehindUntilItsNameWasWritten()

	/**
	 * A set that declares no name is never behind, and nor is an unknown one.
	 *
	 * @return void
	 */
	public function testASetWithoutANameIsNeverBehind(): void {
		$sync = $this->make();

		$this->assertFalse(condition: $sync->nameBehind(tokenSetId: 'amsterdam'));
		$this->assertFalse(condition: $sync->nameBehind(tokenSetId: 'no-such-set'));
	}//end testASetWithoutANameIsNeverBehind()
}//end class
