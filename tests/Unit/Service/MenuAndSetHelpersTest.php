<?php

/**
 * Unit tests for the custom set meta reader, the create-switch move and the email logo address.
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V.
 */

declare(strict_types=1);

namespace OCA\Thematiq\Tests\Unit\Service;

use OCA\Thematiq\AppInfo\Application;
use OCA\Thematiq\Service\AppMenuFormerCreateSwitch;
use OCA\Thematiq\Service\AppMenuSettings;
use OCA\Thematiq\Service\CustomSetMetaReader;
use OCA\Thematiq\Service\CustomTokenSetService;
use OCA\Thematiq\Service\EmailLogoAddress;
use OCA\Thematiq\Service\RuntimeFile\RuntimeFileLocator;
use OCP\IConfig;
use OCP\IURLGenerator;
use PHPUnit\Framework\TestCase;

/**
 * Reads and rewrites stored values without touching a real server.
 */
class MenuAndSetHelpersTest extends TestCase {

	/**
	 * Only custom set ids have a manifest entry.
	 *
	 * @return void
	 */
	public function testMetaReaderIgnoresNonCustomIds(): void {
		$config = $this->createMock(IConfig::class);
		$config->expects(self::never())->method('getAppValue');
		self::assertSame([], (new CustomSetMetaReader($config))->entry('baarn'));
	}//end testMetaReaderIgnoresNonCustomIds()

	/**
	 * A custom id returns its entry and the manifest is read once.
	 *
	 * @return void
	 */
	public function testMetaReaderReturnsTheEntryAndCachesTheManifest(): void {
		$id     = CustomTokenSetService::ID_PREFIX . 'mine';
		$config = $this->createMock(IConfig::class);
		$config->expects(self::once())->method('getAppValue')
			->with(Application::APP_ID, CustomTokenSetService::MANIFEST_KEY, '{}')
			->willReturn(json_encode([$id => ['name' => 'Mine'], 'bad' => 'text']));
		$reader = new CustomSetMetaReader($config);

		self::assertSame(['name' => 'Mine'], $reader->entry($id));
		self::assertSame([], $reader->entry($id . '-other'));
	}//end testMetaReaderReturnsTheEntryAndCachesTheManifest()

	/**
	 * A non-array entry and a broken manifest both read as empty.
	 *
	 * @return void
	 */
	public function testMetaReaderToleratesBadData(): void {
		$id     = CustomTokenSetService::ID_PREFIX . 'x';
		$config = $this->createMock(IConfig::class);
		$config->method('getAppValue')->willReturnOnConsecutiveCalls(json_encode([$id => 'text']), 'not json');
		self::assertSame([], (new CustomSetMetaReader($config))->entry($id));
		self::assertSame([], (new CustomSetMetaReader($config))->entry($id));
	}//end testMetaReaderToleratesBadData()

	/**
	 * With nothing stored under the former key nothing moves.
	 *
	 * @return void
	 */
	public function testFormerSwitchWithNothingStoredDoesNotMove(): void {
		$config = $this->createMock(IConfig::class);
		$config->method('getAppValue')->willReturn('');
		$config->expects(self::never())->method('setAppValue');
		$config->expects(self::never())->method('deleteAppValue');
		self::assertFalse((new AppMenuFormerCreateSwitch($config))->move());
	}//end testFormerSwitchWithNothingStoredDoesNotMove()

	/**
	 * A stored boolean fills the empty new switches and the former key is removed.
	 *
	 * @return void
	 */
	public function testFormerSwitchFillsEmptyNewSwitchesAndDeletesTheOldKey(): void {
		$former = AppMenuSettings::PREFIX . AppMenuSettings::FORMER_CREATE_SWITCH;
		$set    = AppMenuSettings::PREFIX . AppMenuSettings::CREATE_SWITCHES[0];
		$kept   = AppMenuSettings::PREFIX . AppMenuSettings::CREATE_SWITCHES[1];
		$config = $this->createMock(IConfig::class);
		$config->method('getAppValue')->willReturnCallback(
			static fn (string $app, string $key, string $default) => match ($key) {
				$former => 'false',
				$kept => 'true',
				default => '',
			}
		);
		$written = [];
		$config->method('setAppValue')->willReturnCallback(
			static function (string $app, string $key, string $value) use (&$written): void {
				$written[$key] = $value;
			}
		);
		$config->expects(self::once())->method('deleteAppValue')->with(Application::APP_ID, $former);

		self::assertTrue((new AppMenuFormerCreateSwitch($config))->move());
		self::assertSame([$set => 'false'], $written);
	}//end testFormerSwitchFillsEmptyNewSwitchesAndDeletesTheOldKey()

	/**
	 * A stored non-boolean is dropped without copying it.
	 *
	 * @return void
	 */
	public function testFormerSwitchWithANonBooleanOnlyDeletes(): void {
		$config = $this->createMock(IConfig::class);
		$config->method('getAppValue')->willReturn('"yes"');
		$config->expects(self::never())->method('setAppValue');
		$config->expects(self::once())->method('deleteAppValue');
		self::assertTrue((new AppMenuFormerCreateSwitch($config))->move());
	}//end testFormerSwitchWithANonBooleanOnlyDeletes()

	/**
	 * Stripping maps the former switch onto the new ones without overriding explicit values.
	 *
	 * @return void
	 */
	public function testStripMapsTheFormerSwitch(): void {
		[$first, $second] = AppMenuSettings::CREATE_SWITCHES;
		self::assertSame(['a' => 1], AppMenuFormerCreateSwitch::strip(['a' => 1]));

		$result = AppMenuFormerCreateSwitch::strip([AppMenuSettings::FORMER_CREATE_SWITCH => true, $second => false, 'a' => 1]);
		self::assertEquals(['a' => 1, $second => false, $first => true], $result);
		self::assertArrayNotHasKey(AppMenuSettings::FORMER_CREATE_SWITCH, $result);
	}//end testStripMapsTheFormerSwitch()

	/**
	 * An empty logo path has no address.
	 *
	 * @return void
	 */
	public function testLogoAddressForNoPath(): void {
		$address = new EmailLogoAddress($this->createMock(IURLGenerator::class), null);
		self::assertNull($address->urlOf(null));
		self::assertNull($address->urlOf(''));
	}//end testLogoAddressForNoPath()

	/**
	 * A shipped logo goes through the image path with the img prefix removed.
	 *
	 * @return void
	 */
	public function testLogoAddressForAShippedFile(): void {
		$urls = $this->createMock(IURLGenerator::class);
		$urls->expects(self::once())->method('imagePath')->with(Application::APP_ID, 'logo.svg')->willReturn('/apps/thematiq/img/logo.svg');
		$urls->method('getAbsoluteURL')->willReturnCallback(static fn (string $path): string => 'https://nc.test' . $path);
		$files = $this->createMock(RuntimeFileLocator::class);
		$files->method('isShipped')->willReturn(true);

		self::assertSame('https://nc.test/apps/thematiq/img/logo.svg', (new EmailLogoAddress($urls, $files))->urlOf('img/logo.svg'));
	}//end testLogoAddressForAShippedFile()

	/**
	 * Without a runtime locator the path is treated as shipped.
	 *
	 * @return void
	 */
	public function testLogoAddressWithoutALocatorIsShipped(): void {
		$urls = $this->createMock(IURLGenerator::class);
		$urls->expects(self::once())->method('imagePath')->with(Application::APP_ID, 'plain.png')->willReturn('/p');
		$urls->method('getAbsoluteURL')->willReturnArgument(0);
		self::assertSame('/p', (new EmailLogoAddress($urls, null))->urlOf('plain.png'));
	}//end testLogoAddressWithoutALocatorIsShipped()

	/**
	 * A missing shipped image yields no address instead of an error.
	 *
	 * @return void
	 */
	public function testLogoAddressWhenTheImageIsMissing(): void {
		$urls = $this->createMock(IURLGenerator::class);
		$urls->method('imagePath')->willThrowException(new \RuntimeException('gone'));
		self::assertNull((new EmailLogoAddress($urls, null))->urlOf('gone.png'));
	}//end testLogoAddressWhenTheImageIsMissing()

	/**
	 * An uploaded runtime logo is made absolute, and one without a url yields nothing.
	 *
	 * @return void
	 */
	public function testLogoAddressForARuntimeFile(): void {
		$urls = $this->createMock(IURLGenerator::class);
		$urls->method('getAbsoluteURL')->willReturnCallback(static fn (string $path): string => 'https://nc.test' . $path);
		$files = $this->createMock(RuntimeFileLocator::class);
		$files->method('isShipped')->willReturn(false);
		$files->method('url')->willReturnOnConsecutiveCalls('/runtime/up.png', null);
		$address = new EmailLogoAddress($urls, $files);

		self::assertSame('https://nc.test/runtime/up.png', $address->urlOf('up.png'));
		self::assertNull($address->urlOf('lost.png'));
	}//end testLogoAddressForARuntimeFile()
}//end class
