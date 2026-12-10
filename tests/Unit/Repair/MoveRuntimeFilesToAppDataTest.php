<?php

/**
 * Tests for the repair step that moves runtime files into app data.
 *
 * @category  Test
 * @package   OCA\Thematiq\Tests\Unit\Repair
 * @author    Conduction B.V. <info@conduction.nl>
 * @copyright 2026 Conduction B.V.
 * @license   EUPL-1.2 https://joinup.ec.europa.eu/collection/eupl/eupl-text-eupl-12
 * @link      https://www.conduction.nl
 *
 * SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>
 * SPDX-License-Identifier: EUPL-1.2
 *
 * @spec openspec/specs/runtime-file-storage/spec.md
 */

declare(strict_types=1);

namespace OCA\Thematiq\Tests\Unit\Repair;

use OCA\Thematiq\Repair\MoveRuntimeFilesToAppData;
use OCA\Thematiq\Service\RuntimeFile\DirectoryRuntimeFileStore;
use OCA\Thematiq\Service\RuntimeFile\RuntimeFileStore;
use OCP\App\IAppManager;
use OCP\Migration\IOutput;
use PHPUnit\Framework\TestCase;
use Psr\Log\LoggerInterface;
use RuntimeException;

/**
 * What the step reports, what it keeps when the store refuses, and what it logs.
 */
class MoveRuntimeFilesToAppDataTest extends TestCase {

	/**
	 * The app dir.
	 *
	 * @var string
	 */
	private string $appDir;

	/**
	 * The store dir.
	 *
	 * @var string
	 */
	private string $storeDir;

	/**
	 * Set up each test.
	 *
	 * @return void
	 */
	protected function setUp(): void {
		parent::setUp();
		$base = sys_get_temp_dir() . '/thematiq-move-' . bin2hex(random_bytes(4));
		$this->appDir = $base . '/app';
		$this->storeDir = $base . '/store';
		mkdir($this->appDir . '/css/tokens', 0777, true);
		mkdir($this->storeDir, 0777, true);
		file_put_contents($this->appDir . '/css/tokens/custom-new.css', ':root { --a: 1; }');
		file_put_contents($this->appDir . '/css/tokens/custom-old.css', ':root { --a: 2; }');
	}//end setUp()

	/**
	 * Clean up after each test.
	 *
	 * @return void
	 */
	protected function tearDown(): void {
		exec('rm -rf ' . escapeshellarg(dirname($this->appDir)));
		parent::tearDown();
	}//end tearDown()

	/**
	 * The app manager, pointing at the test app directory.
	 *
	 * @return IAppManager The app manager.
	 */
	private function appManager(): IAppManager {
		$appManager = $this->createMock(originalClassName: IAppManager::class);
		$appManager->method('getAppPath')->willReturn($this->appDir . '/');

		return $appManager;
	}//end appManager()

	/**
	 * Only a file the store did not hold yet counts as moved; both leave the app directory.
	 *
	 * @return void
	 */
	public function testOnlyACopiedFileCountsAsMoved(): void {
		$store = new DirectoryRuntimeFileStore(root: $this->storeDir);
		$store->write('css/tokens/custom-old.css', ':root { --a: 3; }');
		$output = $this->createMock(originalClassName: IOutput::class);
		$output->expects($this->once())->method('info')
			->with('thematiq: moved 1 runtime file(s) from the app directory into app data.');

		(new MoveRuntimeFilesToAppData(
			appManager: $this->appManager(),
			store: $store,
			logger: $this->createMock(originalClassName: LoggerInterface::class)
		))->run($output);

		$this->assertSame(expected: ':root { --a: 1; }', actual: $store->read('css/tokens/custom-new.css'));
		$this->assertSame(expected: ':root { --a: 3; }', actual: $store->read('css/tokens/custom-old.css'));
		$this->assertFileDoesNotExist(filename: $this->appDir . '/css/tokens/custom-new.css');
		$this->assertFileDoesNotExist(filename: $this->appDir . '/css/tokens/custom-old.css');
	}//end testOnlyACopiedFileCountsAsMoved()

	/**
	 * A store that throws keeps the file in the app directory, logs it, and does not count it.
	 *
	 * @return void
	 */
	public function testAFailingStoreKeepsTheFileAndLogsIt(): void {
		$store = $this->createMock(originalClassName: RuntimeFileStore::class);
		$store->method('exists')->willReturn(false);
		$store->method('write')->willThrowException(new RuntimeException('disk full'));
		$logger = $this->createMock(originalClassName: LoggerInterface::class);
		$logger->expects($this->exactly(2))->method('warning')
			->with($this->stringContains(string: 'into app data; it stays in the app directory.'));
		$output = $this->createMock(originalClassName: IOutput::class);
		$output->expects($this->once())->method('info')
			->with('thematiq: moved 0 runtime file(s) from the app directory into app data.');

		(new MoveRuntimeFilesToAppData(appManager: $this->appManager(), store: $store, logger: $logger))->run($output);

		$this->assertFileExists(filename: $this->appDir . '/css/tokens/custom-new.css');
		$this->assertFileExists(filename: $this->appDir . '/css/tokens/custom-old.css');
	}//end testAFailingStoreKeepsTheFileAndLogsIt()

	/**
	 * An app path glob() refuses (a pattern past the path length limit) yields no candidates and moves nothing.
	 *
	 * @return void
	 */
	public function testAnAppPathGlobRefusesMovesNothing(): void {
		$appManager = $this->createMock(originalClassName: IAppManager::class);
		$appManager->method('getAppPath')->willReturn('/' . str_repeat('a', 5000) . '/');
		$store = $this->createMock(originalClassName: RuntimeFileStore::class);
		$store->expects($this->never())->method('write');
		$output = $this->createMock(originalClassName: IOutput::class);
		$output->expects($this->once())->method('info')
			->with('thematiq: moved 0 runtime file(s) from the app directory into app data.');

		set_error_handler(static fn (): bool => true);
		try {
			(new MoveRuntimeFilesToAppData(appManager: $appManager, store: $store, logger: $this->createMock(originalClassName: LoggerInterface::class)))->run($output);
		} finally {
			restore_error_handler();
		}
	}//end testAnAppPathGlobRefusesMovesNothing()
	/**
	 * The step names itself in the upgrade output.
	 *
	 * @return void
	 */
	public function testName(): void {
		$step = new MoveRuntimeFilesToAppData(
			appManager: $this->appManager(),
			store: $this->createMock(originalClassName: RuntimeFileStore::class),
			logger: $this->createMock(originalClassName: LoggerInterface::class)
		);

		$this->assertSame(expected: 'Move thematiq runtime files out of the app directory into app data', actual: $step->getName());
	}//end testName()

	/**
	 * Run the step with PHP warnings (from the filesystem calls the test sabotages) swallowed and recorded.
	 *
	 * @param MoveRuntimeFilesToAppData $step   The step.
	 * @param IOutput                   $output The output.
	 *
	 * @return array<int, string> The PHP warnings raised.
	 */
	private function runQuietly(MoveRuntimeFilesToAppData $step, IOutput $output): array {
		$warnings = [];
		set_error_handler(
			function (int $errno, string $message) use (&$warnings): bool {
				$warnings[] = $message;
				return true;
			}
		);
		try {
			$step->run($output);
		} finally {
			restore_error_handler();
		}

		return $warnings;
	}//end runQuietly()

	/**
	 * A file that disappears before it is read is logged, not stored and not counted.
	 *
	 * @return void
	 */
	public function testAnUnreadableFileIsLoggedAndSkipped(): void {
		$appDir = $this->appDir;
		$store = $this->createMock(originalClassName: RuntimeFileStore::class);
		$store->method('exists')->willReturnCallback(
			function (string $name) use ($appDir): bool {
				unlink($appDir . '/' . $name);
				return false;
			}
		);
		$store->expects($this->never())->method('write');
		$logger = $this->createMock(originalClassName: LoggerInterface::class);
		$logged = [];
		$logger->method('warning')->willReturnCallback(
			function (string $message, array $context) use (&$logged): void {
				$logged[] = [$message, $context];
			}
		);
		$output = $this->createMock(originalClassName: IOutput::class);
		$output->expects($this->once())->method('info')
			->with('thematiq: moved 0 runtime file(s) from the app directory into app data.');

		$warnings = $this->runQuietly(
			step: new MoveRuntimeFilesToAppData(appManager: $this->appManager(), store: $store, logger: $logger),
			output: $output
		);

		$this->assertCount(expectedCount: 2, haystack: $warnings);
		$this->assertSame(
			expected: [
				['thematiq: could not read css/tokens/custom-new.css to move it into app data.', ['app' => 'thematiq']],
				['thematiq: could not read css/tokens/custom-old.css to move it into app data.', ['app' => 'thematiq']],
			],
			actual: $logged
		);
	}//end testAnUnreadableFileIsLoggedAndSkipped()

	/**
	 * A copied file whose original cannot be removed still counts as moved, and the leftover is logged.
	 *
	 * @return void
	 */
	public function testAnUnremovableOriginalIsLogged(): void {
		$appDir = $this->appDir;
		$stored = [];
		$store = $this->createMock(originalClassName: RuntimeFileStore::class);
		$store->method('exists')->willReturn(false);
		$store->method('write')->willReturnCallback(
			function (string $name, string $content) use ($appDir, &$stored): void {
				$stored[$name] = $content;
				// Replace the original by a non-empty directory: still writable, but unlink() fails.
				unlink($appDir . '/' . $name);
				mkdir($appDir . '/' . $name . '/keep', 0777, true);
			}
		);
		$logger = $this->createMock(originalClassName: LoggerInterface::class);
		$logged = [];
		$logger->method('warning')->willReturnCallback(
			function (string $message, array $context) use (&$logged): void {
				$logged[] = [$message, $context];
			}
		);
		$output = $this->createMock(originalClassName: IOutput::class);
		$output->expects($this->once())->method('info')
			->with('thematiq: moved 2 runtime file(s) from the app directory into app data.');

		$this->runQuietly(
			step: new MoveRuntimeFilesToAppData(appManager: $this->appManager(), store: $store, logger: $logger),
			output: $output
		);

		$this->assertSame(
			expected: ['css/tokens/custom-new.css' => ':root { --a: 1; }', 'css/tokens/custom-old.css' => ':root { --a: 2; }'],
			actual: $stored
		);
		$this->assertCount(expectedCount: 2, haystack: $logged);
		$this->assertSame(
			expected: 'thematiq: css/tokens/custom-new.css is now in app data, but the copy in the app directory could not be removed. '
				. 'Remove it by hand to clear the code integrity warning.',
			actual: $logged[0][0]
		);
		$this->assertSame(expected: ['app' => 'thematiq'], actual: $logged[0][1]);
	}//end testAnUnremovableOriginalIsLogged()
}//end class
