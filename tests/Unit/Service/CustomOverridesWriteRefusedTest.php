<?php

/**
 * Unit test for a refused overrides write: the save fails and the file on disk stays as it was.
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V.
 */

declare(strict_types=1);

namespace OCA\Thematiq\Tests\Unit\Service;

use OCA\Thematiq\Service\ContrastService;
use OCA\Thematiq\Service\CssParserService;
use OCA\Thematiq\Service\CustomOverridesService;
use OCA\Thematiq\Service\DarkPaletteService;
use OCA\Thematiq\Service\DesignSystemService;
use OCA\Thematiq\Service\OverridesSetContext;
use OCA\Thematiq\Service\OverridesStorage;
use OCA\Thematiq\Service\RuntimeFile\DirectoryRuntimeFileStore;
use OCA\Thematiq\Service\RuntimeFile\RuntimeFileStore;
use OCA\Thematiq\Tests\Unit\Support\FileList;
use OCP\App\IAppManager;
use OCP\IConfig;
use PHPUnit\Framework\TestCase;
use Psr\Log\LoggerInterface;
use RuntimeException;

/**
 * A css/ directory the web server cannot write: the save throws and the existing overrides file is untouched.
 *
 * The store is the real directory store with its write refused the way a
 * read-only directory refuses it, because the test suite may run as root,
 * whom file permissions do not stop.
 *
 * @spec openspec/specs/custom-css-overrides/spec.md#requirement-readwrite-php-endpoint
 */
class CustomOverridesWriteRefusedTest extends TestCase {

	/**
	 * The temp app dir.
	 *
	 * @var string
	 */
	private string $appDir;

	/**
	 * The service under test.
	 *
	 * @var CustomOverridesService
	 */
	private CustomOverridesService $service;

	/**
	 * Wire the service over a temp app dir whose store refuses writes.
	 *
	 * @return void
	 */
	protected function setUp(): void {
		parent::setUp();

		$this->appDir = sys_get_temp_dir() . '/thematiq-refused-' . bin2hex(random_bytes(4));
		mkdir($this->appDir . '/css', 0777, true);
		file_put_contents(
			$this->appDir . '/token-sets.json',
			json_encode([['id' => 'nextcloud', 'name' => 'Nextcloud (Base)', 'design_system' => 'none']])
		);

		$appManager = $this->createMock(originalClassName: IAppManager::class);
		$appManager->method('getAppPath')->willReturn($this->appDir);

		$config = $this->createMock(originalClassName: IConfig::class);
		$config->method('getAppValue')->willReturnCallback(
			static fn (string $app, string $key, $default = '') => ($key === 'token_set' ? 'nextcloud' : $default)
		);

		$parser = new CssParserService();
		$store = new class(inner: new DirectoryRuntimeFileStore(root: $this->appDir)) implements RuntimeFileStore {
			/**
			 * Wrap the real store.
			 *
			 * @param DirectoryRuntimeFileStore $inner The real store.
			 */
			public function __construct(
				private DirectoryRuntimeFileStore $inner,
			) {
			}

			public function read(string $name): ?string {
				return $this->inner->read(name: $name);
			}

			public function write(string $name, string $content): void {
				throw new RuntimeException('Could not write ' . $name);
			}

			public function exists(string $name): bool {
				return $this->inner->exists(name: $name);
			}

			public function delete(string $name): void {
				throw new RuntimeException('Could not delete ' . $name);
			}

			public function listDirectory(string $directory): array {
				return $this->inner->listDirectory(directory: $directory);
			}

			public function revision(string $name): string {
				return $this->inner->revision(name: $name);
			}
		};

		$this->service = new CustomOverridesService(
			storage: new OverridesStorage(
				store: $store,
				cssParser: $parser,
				darkPalette: new DarkPaletteService(
					contrast: new ContrastService(),
					parser: $parser,
					appManager: $appManager,
					logger: $this->createMock(originalClassName: LoggerInterface::class)
				)
			),
			setContext: new OverridesSetContext(
				config: $config,
				designSystems: new DesignSystemService(appManager: $appManager, config: $config)
			)
		);
	}//end setUp()

	/**
	 * Remove the temp app dir.
	 *
	 * @return void
	 */
	protected function tearDown(): void {
		foreach (FileList::glob(pattern: $this->appDir . '/css/*') as $file) {
			unlink($file);
		}

		rmdir($this->appDir . '/css');
		unlink($this->appDir . '/token-sets.json');
		rmdir($this->appDir);
		parent::tearDown();
	}//end tearDown()

	/**
	 * The refused save throws, and every overrides file keeps its bytes and its tokens.
	 *
	 * @return void
	 */
	public function testARefusedWriteThrowsAndLeavesTheExistingFileUnchanged(): void {
		$before = [];
		foreach (['custom-overrides.css', 'custom-overrides-nextcloud.css'] as $file) {
			$before[$file] = ":root {\n  --color-primary: #154273;\n}\n";
			file_put_contents($this->appDir . '/css/' . $file, $before[$file]);
		}

		$tokensBefore = $this->service->read();
		$this->assertNotSame(expected: [], actual: $tokensBefore);

		try {
			$this->service->write(tokens: ['--color-primary' => '#e17000']);
			$this->fail(message: 'A write the store refused was reported as saved.');
		} catch (RuntimeException $exception) {
			$this->assertStringContainsString(needle: 'Could not write', haystack: $exception->getMessage());
		}

		foreach ($before as $file => $bytes) {
			$this->assertSame(expected: $bytes, actual: file_get_contents($this->appDir . '/css/' . $file));
		}

		$this->assertSame(expected: $tokensBefore, actual: $this->service->read());
	}//end testARefusedWriteThrowsAndLeavesTheExistingFileUnchanged()
}//end class
