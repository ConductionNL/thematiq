<?php

/**
 * Unit tests for the dark logo choice and the own dark logo file.
 *
 * @category Test
 * @package  OCA\Thematiq\Tests\Unit\Service
 *
 * @author    Conduction Development Team <info@conduction.nl>
 * @copyright 2026 Conduction B.V.
 * @license   EUPL-1.2 https://joinup.ec.europa.eu/collection/eupl/eupl-text-eupl-12
 *
 * @link https://conduction.nl
 *
 * @spec openspec/specs/admin-settings/spec.md#requirement-the-dark-version-of-the-logo-is-a-choice-req-aset-109
 */

declare(strict_types=1);

namespace OCA\Thematiq\Tests\Unit\Service;

use OCA\Thematiq\Service\DarkLogoService;
use OCA\Thematiq\Service\LogoLayerService;
use OCP\Files\IAppData;
use OCP\Files\SimpleFS\ISimpleFile;
use OCP\Files\SimpleFS\ISimpleFolder;
use OCP\IConfig;
use PHPUnit\Framework\TestCase;
use RuntimeException;

/**
 * DarkLogoService on in-memory config and app data.
 */
class DarkLogoServiceTest extends TestCase {

	/**
	 * The app config values.
	 *
	 * @var array<string, string>
	 */
	private array $app = [];

	/**
	 * The stored files by name.
	 *
	 * @var array<string, string>
	 */
	private array $files = [];

	/**
	 * The service.
	 *
	 * @param string|null $setDark The set's dark logo path the layer service reports.
	 *
	 * @return DarkLogoService
	 */
	private function service(?string $setDark = null): DarkLogoService {
		$config = $this->createMock(originalClassName: IConfig::class);
		$config->method('getAppValue')->willReturnCallback(fn (string $app, string $key, $default = '') => ($this->app[$key] ?? $default));
		$config->method('setAppValue')->willReturnCallback(
			function (string $app, string $key, $value): void {
				$this->app[$key] = (string)$value;
			}
		);
		$folder = $this->createMock(originalClassName: ISimpleFolder::class);
		$folder->method('fileExists')->willReturnCallback(fn (string $name): bool => isset($this->files[$name]));
		$folder->method('newFile')->willReturnCallback(
			function (string $name, $content = null): ISimpleFile {
				$this->files[$name] = (string)$content;

				return $this->createMock(originalClassName: ISimpleFile::class);
			}
		);
		$folder->method('getFile')->willReturnCallback(
			function (string $name): ISimpleFile {
				$file = $this->createMock(originalClassName: ISimpleFile::class);
				$file->method('getContent')->willReturnCallback(fn (): string => $this->files[$name]);
				$file->method('delete')->willReturnCallback(
					function () use ($name): void {
						unset($this->files[$name]);
					}
				);

				return $file;
			}
		);
		$appData = $this->createMock(originalClassName: IAppData::class);
		$appData->method('getFolder')->willReturn($folder);
		$logos = $this->createMock(originalClassName: LogoLayerService::class);
		$logos->method('shippedLogo')->willReturn($setDark);

		return new DarkLogoService(appData: $appData, config: $config, logos: $logos);
	}//end service()

	/**
	 * The choice defaults to the set, refuses an unknown value and needs a file for `custom`.
	 *
	 * @return void
	 */
	public function testTheChoice(): void {
		$service = $this->service();
		$this->assertSame(expected: 'set', actual: $service->getMode());

		$service->setMode(mode: 'same');
		$this->assertSame(expected: 'same', actual: $service->getMode());

		try {
			$service->setMode(mode: 'custom');
			$this->fail(message: 'custom without a file must be refused');
		} catch (RuntimeException $e) {
			$this->assertSame(expected: 409, actual: $e->getCode());
		}

		try {
			$service->setMode(mode: 'nonsense');
			$this->fail(message: 'an unknown choice must be refused');
		} catch (RuntimeException $e) {
			$this->assertSame(expected: 422, actual: $e->getCode());
		}

		$this->app[DarkLogoService::KEY_MODE] = 'nonsense';
		$this->assertSame(expected: 'set', actual: $service->getMode());
	}//end testTheChoice()

	/**
	 * A PNG is kept with its name, replaces an earlier SVG, and can then be chosen.
	 *
	 * @return void
	 */
	public function testAnOwnFile(): void {
		$service = $this->service();
		$service->store(bytes: '<svg xmlns="http://www.w3.org/2000/svg"></svg>', name: 'first.svg');
		$png = "\x89PNG\r\n\x1a\n" . str_repeat("\0", 32);
		$meta = $service->store(bytes: $png, name: 'C:\\logos\\wit.png');

		$this->assertSame(expected: 'image/png', actual: $meta['mime']);
		$this->assertSame(expected: 'wit.png', actual: $meta['name']);
		$this->assertSame(expected: ['logo.png'], actual: array_keys($this->files));
		$this->assertSame(expected: ['bytes' => $png, 'mime' => 'image/png'], actual: $service->read());

		$service->setMode(mode: 'custom');
		$this->assertSame(expected: 'custom', actual: $service->getMode());
	}//end testAnOwnFile()

	/**
	 * A file over 2 MB, another type and an SVG with script are refused.
	 *
	 * @return void
	 */
	public function testRefusedFiles(): void {
		$service = $this->service();
		$cases = [
			[413, "\x89PNG\r\n\x1a\n" . str_repeat('a', (DarkLogoService::MAX_BYTES + 1))],
			[422, "\xFF\xD8\xFF" . 'jpeg'],
			[422, '<svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script></svg>'],
			[422, 'plain text'],
		];
		foreach ($cases as [$code, $bytes]) {
			try {
				$service->store(bytes: $bytes, name: 'x');
				$this->fail(message: 'must be refused: ' . $code);
			} catch (RuntimeException $e) {
				$this->assertSame(expected: $code, actual: $e->getCode());
			}
		}

		$this->assertSame(expected: [], actual: $this->files);
		$this->assertNull(actual: $service->getAsset());
	}//end testRefusedFiles()

	/**
	 * The set's dark logo is named by its file name.
	 *
	 * @return void
	 */
	public function testTheSetFile(): void {
		$this->assertSame(expected: 'zuiddrecht-dark.svg', actual: $this->service(setDark: 'img/logos/zuiddrecht-dark.svg')->setFile(tokenSet: 'zuiddrecht'));
		$this->assertNull(actual: $this->service()->setFile(tokenSet: 'zuiddrecht'));
	}//end testTheSetFile()
}//end class
