<?php

/**
 * DarkPaletteService's guard branches: what it refuses to derive, repair, write or delete.
 *
 * @category Test
 * @package  OCA\Thematiq\Tests\Unit\Service
 *
 * @author    Conduction Development Team <info@conduction.nl>
 * @copyright 2026 Conduction B.V.
 * @license   EUPL-1.2 https://joinup.ec.europa.eu/collection/eupl/eupl-text-eupl-12
 *
 * @link https://github.com/ConductionNL/thematiq
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>
 *
 * @spec openspec/specs/dark-mode/spec.md
 */

declare(strict_types=1);

namespace OCA\Thematiq\Tests\Unit\Service;

use OCA\Thematiq\Service\ColourRgba;
use OCA\Thematiq\Service\ContrastActionCheck;
use OCA\Thematiq\Service\ContrastCandidateVerdict;
use OCA\Thematiq\Service\ContrastService;
use OCA\Thematiq\Service\CssParserService;
use OCA\Thematiq\Service\CssVarResolver;
use OCA\Thematiq\Service\DarkPaletteService;
use OCA\Thematiq\Service\ManifestTokenSetChain;
use OCA\Thematiq\Service\RuntimeFile\AppFilePath;
use OCA\Thematiq\Service\RuntimeFile\RuntimeFileStore;
use OCA\Thematiq\Service\TokenSetManifestFile;
use OCP\App\IAppManager;
use PHPUnit\Framework\Attributes\CoversClass;
use PHPUnit\Framework\Attributes\UsesClass;
use PHPUnit\Framework\MockObject\MockObject;
use PHPUnit\Framework\TestCase;
use Psr\Log\LoggerInterface;
use ReflectionMethod;

/**
 * Unit tests for DarkPaletteService's guards.
 */
#[CoversClass(DarkPaletteService::class)]
#[UsesClass(ContrastService::class)]
#[UsesClass(CssParserService::class)]
#[UsesClass(TokenSetManifestFile::class)]
#[UsesClass(AppFilePath::class)]
#[UsesClass(ColourRgba::class)]
#[UsesClass(ManifestTokenSetChain::class)]
#[UsesClass(ContrastActionCheck::class)]
#[UsesClass(ContrastCandidateVerdict::class)]
#[UsesClass(CssVarResolver::class)]
class DarkPaletteServiceEdgesTest extends TestCase {

	/**
	 * The runtime store.
	 *
	 * @var RuntimeFileStore&MockObject
	 */
	private RuntimeFileStore $store;

	/**
	 * The service, writing to the mocked store.
	 *
	 * @var DarkPaletteService
	 */
	private DarkPaletteService $service;

	/**
	 * Build the service against this repository and a mocked runtime store.
	 *
	 * @return void
	 */
	protected function setUp(): void {
		parent::setUp();

		$appManager = $this->createMock(originalClassName: IAppManager::class);
		$appManager->method('getAppPath')->willReturn(\dirname(__DIR__, 3));
		$this->store = $this->createMock(originalClassName: RuntimeFileStore::class);

		$this->service = new DarkPaletteService(
			contrast: new ContrastService(),
			parser: new CssParserService(),
			appManager: $appManager,
			logger: $this->createMock(originalClassName: LoggerInterface::class),
			store: $this->store
		);
	}//end setUp()

	/**
	 * Call one of the service's private steps.
	 *
	 * @param string $method The step.
	 * @param array<int, mixed> $args The positional arguments.
	 *
	 * @return mixed
	 */
	private function step(string $method, array $args): mixed {
		return (new ReflectionMethod(DarkPaletteService::class, $method))->invokeArgs($this->service, $args);
	}//end step()

	/**
	 * An `-rgb` companion of a colour that does not parse is not regenerated; one that does is.
	 *
	 * @return void
	 */
	public function testAnRgbCompanionNeedsAParsableColour(): void {
		$this->assertNull(actual: $this->step(method: 'rgbCompanion', args: ['--x-rgb', ['--x' => 'var(--elsewhere)']]));
		$this->assertSame(expected: '18, 52, 86', actual: $this->step(method: 'rgbCompanion', args: ['--x-rgb', ['--x' => '#123456']]));
	}//end testAnRgbCompanionNeedsAParsableColour()

	/**
	 * A pair with a side that is no literal colour is left as it is.
	 *
	 * @return void
	 */
	public function testAnUnevaluatedPairIsNotRepaired(): void {
		$this->assertSame(expected: 'var(--fg)', actual: $this->step(method: 'repairForeground', args: ['var(--fg)', ['background' => '#000000', 'threshold' => 4.5]]));
		$this->assertSame(expected: '#777777', actual: $this->step(method: 'repairForeground', args: ['#777777', ['background' => 'transparent-ish', 'threshold' => 4.5]]));
	}//end testAnUnevaluatedPairIsNotRepaired()

	/**
	 * The hue sector of a red-dominant colour wraps by 6 only when green is below blue.
	 *
	 * @return void
	 */
	public function testTheHueSectorWrapsOnlyWhenGreenIsBelowBlue(): void {
		$sectors = [
			[5.5, [1.0, 0.0, 0.5]],
			[0.5, [1.0, 0.5, 0.0]],
			[2.5, [0.0, 1.0, 0.5]],
		];
		foreach ($sectors as [$expected, $channels]) {
			$this->assertEqualsWithDelta(expected: $expected, actual: $this->step(method: 'hueSector', args: [$channels, 1.0]), delta: 0.0001);
		}
	}//end testTheHueSectorWrapsOnlyWhenGreenIsBelowBlue()

	/**
	 * A foreground that cannot be repaired is snapped, and the log names the threshold, the original and the colour chosen.
	 *
	 * @return void
	 */
	public function testASnappedForegroundIsLoggedWithItsThresholdOriginalAndChoice(): void {
		$logger = $this->createMock(originalClassName: LoggerInterface::class);
		$logger->expects($this->once())->method('warning')->with(
			$this->callback(callback: static fn (string $message): bool => str_contains($message, 'snapped')),
			['threshold' => 4.5, 'original' => '#808080', 'chosen' => '#111111']
		);
		$appManager = $this->createMock(originalClassName: IAppManager::class);
		$appManager->method('getAppPath')->willReturn(\dirname(__DIR__, 3));
		$service = new DarkPaletteService(
			contrast: new ContrastService(),
			parser: new CssParserService(),
			appManager: $appManager,
			logger: $logger,
			store: $this->store
		);

		$snap = new ReflectionMethod(DarkPaletteService::class, 'snapForeground');
		$chosen = $snap->invokeArgs($service, [[240, 240, 240], ['threshold' => 4.5, 'original' => '#808080']]);

		$this->assertSame(expected: '#111111', actual: $chosen);
	}//end testASnappedForegroundIsLoggedWithItsThresholdOriginalAndChoice()

	/**
	 * When the source vanishes between the check and the write, nothing is written.
	 *
	 * @return void
	 */
	public function testAVanishedSourceWritesNothing(): void {
		$this->store->method('read')->willReturn(null);
		$this->store->expects($this->never())->method('write');

		$this->assertSame(
			expected: ['written' => false, 'skipped' => true, 'reason' => 'ineligible', 'warnings' => []],
			actual: $this->step(method: 'writeGenerated', args: ['custom-vanished'])
		);
	}//end testAVanishedSourceWritesNothing()

	/**
	 * A shipped set's dark variant is never deleted by a service that may not write shipped output.
	 *
	 * @return void
	 */
	public function testAShippedDarkVariantIsNotDeleted(): void {
		$this->store->expects($this->never())->method('delete');

		$this->service->deleteDarkVariant(setId: 'nldesign-shipped');
	}//end testAShippedDarkVariantIsNotDeleted()

	/**
	 * A negative hue wraps around the circle.
	 *
	 * @return void
	 */
	public function testANegativeHueWraps(): void {
		$this->assertSame(expected: [0, 0, 255], actual: $this->step(method: 'hslToRgb', args: [[-120.0, 1.0, 0.5]]));
		$this->assertSame(
			expected: $this->step(method: 'hslToRgb', args: [[330.0, 0.6, 0.4]]),
			actual: $this->step(method: 'hslToRgb', args: [[-30.0, 0.6, 0.4]])
		);
	}//end testANegativeHueWraps()

	/**
	 * A service reading its shipped files from a scratch app directory.
	 *
	 * @param string $appDir The app directory.
	 *
	 * @return DarkPaletteService
	 */
	private function serviceAt(string $appDir): DarkPaletteService {
		$appManager = $this->createMock(originalClassName: IAppManager::class);
		$appManager->method('getAppPath')->willReturn($appDir);

		return new DarkPaletteService(
			contrast: new ContrastService(),
			parser: new CssParserService(),
			appManager: $appManager,
			logger: $this->createMock(originalClassName: LoggerInterface::class),
			store: $this->store
		);
	}//end serviceAt()

	/**
	 * A shipped set file and a tokens directory that cannot be read give nothing, not an error.
	 *
	 * @return void
	 */
	public function testUnreadableShippedFilesGiveNothing(): void {
		if (posix_geteuid() === 0) {
			$this->markTestSkipped(message: 'root reads a file whatever its mode');
		}

		$appDir = sys_get_temp_dir() . '/thematiq-dark-unreadable-' . bin2hex(random_bytes(4));
		mkdir($appDir . '/css/tokens', 0777, true);
		file_put_contents($appDir . '/css/tokens/locked.css', ":root { --nldesign-color-text: #000000; }\n");
		$service = $this->serviceAt(appDir: $appDir);
		$this->store->method('listDirectory')->willReturn(['css/tokens/custom-one.css']);

		try {
			$this->assertSame(expected: ['custom-one', 'locked'], actual: $service->discoverAllSetIds());

			chmod($appDir . '/css/tokens/locked.css', 0);
			$this->assertNull(actual: @(new ReflectionMethod(DarkPaletteService::class, 'readTokenCss'))->invokeArgs($service, ['locked']));

			chmod($appDir . '/css/tokens', 0);
			$this->assertSame(expected: ['custom-one'], actual: @$service->discoverAllSetIds());
		} finally {
			chmod($appDir . '/css/tokens', 0777);
			chmod($appDir . '/css/tokens/locked.css', 0666);
			exec('rm -rf ' . escapeshellarg($appDir));
		}
	}//end testUnreadableShippedFilesGiveNothing()
}//end class
