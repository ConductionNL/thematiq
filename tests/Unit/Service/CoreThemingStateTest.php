<?php

/**
 * Unit tests for the core theming state helper.
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V.
 */

declare(strict_types=1);

namespace OCA\Thematiq\Tests\Unit\Service;

use OCA\Thematiq\AppInfo\Application;
use OCA\Thematiq\Service\CoreThemingState;
use OCA\Thematiq\Service\ThemingService;
use OCA\Theming\ImageManager;
use OCP\IConfig;
use PHPUnit\Framework\TestCase;

/**
 * Reads the core theming values and keeps the record of which images were synced.
 */
class CoreThemingStateTest extends TestCase {

	/**
	 * The snapshot joins core colours, image facts, defaults and the synced images.
	 *
	 * @return void
	 */
	public function testSnapshot(): void {
		$config = $this->createMock(IConfig::class);
		$config->method('getAppValue')->willReturnCallback(
			static fn (string $app, string $key, string $default): string => match ($app . '/' . $key) {
				'theming/primary_color' => '#154273',
				'theming/background_color' => '#ffffff',
				'theming/backgroundMime' => 'image/png',
				Application::APP_ID . '/synced_logo' => 'logo.svg',
				default => $default,
			}
		);
		$images = $this->createMock(ImageManager::class);
		$images->method('getImageUrl')->willReturnCallback(static fn (string $key): string => '/img/' . $key);
		$images->method('hasImage')->willReturnCallback(static fn (string $key): bool => $key === 'logo');
		$theming = $this->createMock(ThemingService::class);
		$theming->method('getImageManager')->willReturn($images);
		$theming->method('getDefaultColors')->willReturn(['primary_color' => '#0082c9', 'background_color' => '#000000']);

		self::assertSame([
			'primary_color' => '#154273',
			'background_color' => '#ffffff',
			'logo_url' => '/img/logo',
			'background_url' => '/img/background',
			'has_custom_logo' => true,
			'has_custom_logoheader' => false,
			'has_custom_favicon' => false,
			'has_custom_background' => false,
			'background_mime' => 'image/png',
			'default_primary_color' => '#0082c9',
			'default_background_color' => '#000000',
			'synced_logo' => 'logo.svg',
			'synced_background' => '',
			'synced_logoheader' => '',
			'synced_favicon' => '',
		], (new CoreThemingState($config, $theming))->snapshot());
	}//end testSnapshot()

	/**
	 * Remembering stores each named image under the synced prefix.
	 *
	 * @return void
	 */
	public function testRememberSyncedImages(): void {
		$config = $this->createMock(IConfig::class);
		$written = [];
		$config->method('setAppValue')->willReturnCallback(
			static function (string $app, string $key, string $value) use (&$written): void {
				$written[$app . '/' . $key] = $value;
			}
		);
		(new CoreThemingState($config, $this->createMock(ThemingService::class)))
			->rememberSyncedImages(['logo', 'favicon'], ['logo' => 'a.svg', 'favicon' => 'f.png', 'background' => 'ignored']);
		self::assertSame([Application::APP_ID . '/synced_logo' => 'a.svg', Application::APP_ID . '/synced_favicon' => 'f.png'], $written);
	}//end testRememberSyncedImages()

	/**
	 * Forgetting clears all four image records.
	 *
	 * @return void
	 */
	public function testForgetSyncedImages(): void {
		$config = $this->createMock(IConfig::class);
		$deleted = [];
		$config->method('deleteAppValue')->willReturnCallback(
			static function (string $app, string $key) use (&$deleted): void {
				$deleted[] = $key;
			}
		);
		(new CoreThemingState($config, $this->createMock(ThemingService::class)))->forgetSyncedImages();
		self::assertSame(['synced_logo', 'synced_logoheader', 'synced_favicon', 'synced_background'], $deleted);
	}//end testForgetSyncedImages()

	/**
	 * Each counted sync adds one to the stored total.
	 *
	 * @return void
	 */
	public function testCountSync(): void {
		$config = $this->createMock(IConfig::class);
		$config->method('getAppValue')->with(Application::APP_ID, 'theming_syncs_total', '0')->willReturn('41');
		$config->expects(self::once())->method('setAppValue')->with(Application::APP_ID, 'theming_syncs_total', '42');
		(new CoreThemingState($config, $this->createMock(ThemingService::class)))->countSync();
	}//end testCountSync()
}//end class
