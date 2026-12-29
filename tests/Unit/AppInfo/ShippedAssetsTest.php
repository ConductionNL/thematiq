<?php

/**
 * Every script and style the app registers with the server is a file the app ships.
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V.
 *
 * @spec openspec/specs/app-identity/spec.md#scenario-assets-resolve-under-the-new-id
 */

declare(strict_types=1);

namespace OCA\Thematiq\Tests\Unit\AppInfo;

use PHPUnit\Framework\TestCase;
use RecursiveDirectoryIterator;
use RecursiveIteratorIterator;

/**
 * A page that loads this app's scripts and styles must find every asset under the app's id.
 */
class ShippedAssetsTest extends TestCase
{
	private const APP_ROOT = __DIR__ . '/../../..';

	/**
	 * Every literal or class-constant asset name passed to Util::addScript / addStyle in lib/.
	 *
	 * @return array<int, array{string, string, string}> kind (js or css), asset name, calling file
	 */
	private function registeredAssets(): array
	{
		$found = [];
		$files = new RecursiveIteratorIterator(new RecursiveDirectoryIterator(self::APP_ROOT . '/lib'));
		foreach ($files as $file) {
			if ($file->getExtension() !== 'php') {
				continue;
			}

			$source = (string) file_get_contents($file->getPathname());
			$constants = [];
			if (preg_match_all("/const\s+([A-Z_]+)\s*=\s*'([a-z0-9-]+)';/", $source, $declared, PREG_SET_ORDER) > 0) {
				foreach ($declared as $match) {
					$constants[$match[1]] = $match[2];
				}
			}

			$pattern = "/Util::add(Script|Style)\(\s*(?:application:\s*)?[A-Za-z:_]+(?:::APP_ID)?\s*,\s*(?:file:\s*)?(?:'([a-z0-9-]+)'|self::([A-Z_]+))/";
			if (preg_match_all($pattern, $source, $calls, PREG_SET_ORDER) === 0) {
				continue;
			}

			foreach ($calls as $call) {
				$name = $call[2];
				if ($name === '') {
					$name = $constants[$call[3] ?? ''] ?? '';
				}

				if ($name === '') {
					continue;
				}

				$kind = 'css';
				if ($call[1] === 'Script') {
					$kind = 'js';
				}

				$found[] = [$kind, $name, $file->getFilename()];
			}
		}

		return $found;
	}

	/**
	 * The registration scan finds assets at all, so the resolve check below cannot pass on an empty list.
	 *
	 * @return void
	 */
	public function testTheScanFindsTheRegisteredAssets(): void
	{
		$assets = $this->registeredAssets();

		self::assertGreaterThan(expected: 5, actual: count($assets));
		self::assertContains(needle: ['js', 'preview-banner', 'ThemePreviewBannerService.php'], haystack: $assets);
		self::assertContains(needle: ['css', 'preview-banner', 'ThemePreviewBannerService.php'], haystack: $assets);
	}

	/**
	 * Every registered script and style is a file in js/ or css/ of this app.
	 *
	 * @return void
	 */
	public function testEveryRegisteredAssetResolvesToAShippedFile(): void
	{
		$missing = [];
		foreach ($this->registeredAssets() as [$kind, $name, $caller]) {
			if (is_file(self::APP_ROOT . '/' . $kind . '/' . $name . '.' . $kind) === false) {
				$missing[] = $kind . '/' . $name . '.' . $kind . ' (registered in ' . $caller . ')';
			}
		}

		self::assertSame(expected: [], actual: $missing, message: 'Registered assets that no file backs.');
	}
}
