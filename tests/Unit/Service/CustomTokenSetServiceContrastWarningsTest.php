<?php

/**
 * Unit tests for CustomTokenSetService.
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V.
 *
 * @spec openspec/specs/custom-token-sets/spec.md
 */

declare(strict_types=1);

namespace OCA\Thematiq\Tests\Unit\Service;

use OCA\Thematiq\Service\ContrastService;
use OCA\Thematiq\Service\CssParserService;
use OCA\Thematiq\Service\CustomTokenSetService;
use OCA\Thematiq\Service\CustomTokenSetValidator;
use OCA\Thematiq\Service\DarkPaletteService;
use OCA\Thematiq\Service\NewCustomTokenSet;
use OCA\Thematiq\Service\RuntimeFile\DirectoryRuntimeFileStore;
use OCP\App\IAppManager;
use OCP\IConfig;
use PHPUnit\Framework\TestCase;
use Psr\Log\LoggerInterface;
use RuntimeException;

/**
 * Unit tests for the custom token set storage/lifecycle service.
 *
 * Covers tasks.md#task-5.4: slug derivation, collision (409), delete-active
 * fallback, and manifest round-trip. Uses a real temp directory as the app
 * path so the atomic file write/rename is exercised end-to-end.
 */
class CustomTokenSetServiceContrastWarningsTest extends TestCase {

	/**
	 * The temp app directory standing in for the nldesign app path.
	 *
	 * @var string
	 */
	private string $appDir;

	/**
	 * In-memory appconfig store: key => value.
	 *
	 * @var array<string, string>
	 */
	private array $appConfig = [];

	/**
	 * The service under test.
	 *
	 * @var CustomTokenSetService
	 */
	private CustomTokenSetService $service;

	/**
	 * Set up a temp app dir + mocked config before each test.
	 *
	 * @return void
	 */
	protected function setUp(): void {
		parent::setUp();

		$this->appDir = sys_get_temp_dir() . '/nldesign-test-' . uniqid();
		mkdir($this->appDir . '/css/tokens', 0777, true);

		$appManager = $this->createMock(type: IAppManager::class);
		$appManager->method('getAppPath')->willReturn($this->appDir);

		$config = $this->createMock(type: IConfig::class);
		$config->method('getAppValue')->willReturnCallback(
			fn (string $app, string $key, $default = '') => ($this->appConfig[$key] ?? $default)
		);
		$config->method('setAppValue')->willReturnCallback(
			function (string $app, string $key, $value): void {
				$this->appConfig[$key] = $value;
			}
		);

		$this->service = new CustomTokenSetService(
			store: new DirectoryRuntimeFileStore(root: $appManager->getAppPath('thematiq')),
			config: $config,
			validator: new CustomTokenSetValidator(),
			contrast: new ContrastService(),
			darkPalette: new DarkPaletteService(
				contrast: new ContrastService(),
				parser: new CssParserService(),
				appManager: $appManager,
				logger: $this->createMock(type: LoggerInterface::class)
			)
		);
	}//end setUp()

	/**
	 * Remove the temp app dir after each test.
	 *
	 * @return void
	 */
	protected function tearDown(): void {
		$this->rrmdir(dir: $this->appDir);
		parent::tearDown();
	}//end tearDown()

	/**
	 * Recursively remove a directory tree.
	 *
	 * @param string $dir The directory to remove.
	 *
	 * @return void
	 */
	private function rrmdir(string $dir): void {
		if (is_dir($dir) === false) {
			return;
		}

		foreach (scandir($dir) as $entry) {
			if ($entry === '.' || $entry === '..') {
				continue;
			}

			$path = $dir . '/' . $entry;
			if (is_dir($path) === true) {
				$this->rrmdir(dir: $path);
			} else {
				unlink($path);
			}
		}

		rmdir($dir);
	}//end rrmdir()

	/**
	 * Scenario: Low-contrast upload succeeds with a warning. The upload is stored
	 * and the response names the pair with the computed ratio and the 4.5:1 AA
	 * threshold.
	 *
	 * @spec openspec/specs/custom-token-sets/spec.md
	 *
	 * @return void
	 * @spec openspec/specs/custom-token-sets/spec.md#scenario-low-contrast-upload-succeeds-with-a-warning
	 */
	public function testALowContrastUploadSucceedsWithAWarningNamingTheRatioAndTheThreshold(): void {
		$result = $this->service->store(
			set: new NewCustomTokenSet(
				fields: [
					'displayName' => 'Grey On White',
					'description' => '',
					'declarations' => [
						'--nldesign-color-primary' => '#cccccc',
						'--nldesign-color-primary-text' => '#ffffff',
					],
				]
			)
		);

		$this->assertSame(expected: 'custom-grey-on-white', actual: $result['id']);
		$this->assertFileExists(filename: $this->appDir . '/css/tokens/custom-grey-on-white.css');
		$this->assertNotEmpty(actual: $result['warnings']);

		$warning = $result['warnings'][0];
		$this->assertSame(expected: 4.5, actual: (float) $warning['threshold']);
		$this->assertEqualsWithDelta(expected: 1.6, actual: (float) $warning['ratio'], delta: 0.1);
	}//end testALowContrastUploadSucceedsWithAWarningNamingTheRatioAndTheThreshold()

	/**
	 * Scenario: Compliant upload produces no warnings.
	 *
	 * @spec openspec/specs/custom-token-sets/spec.md
	 *
	 * @return void
	 * @spec openspec/specs/custom-token-sets/spec.md#scenario-compliant-upload-produces-no-warnings
	 */
	public function testACompliantUploadHasNoWarnings(): void {
		$result = $this->service->store(
			set: new NewCustomTokenSet(
				fields: [
					'displayName' => 'Rijksblauw',
					'description' => '',
					'declarations' => [
						'--nldesign-color-primary' => '#154273',
						'--nldesign-color-primary-text' => '#ffffff',
					],
				]
			)
		);

		$this->assertSame(expected: [], actual: $result['warnings']);
	}//end testACompliantUploadHasNoWarnings()
}//end class
