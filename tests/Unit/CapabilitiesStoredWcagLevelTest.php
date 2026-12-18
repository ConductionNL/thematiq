<?php

/**
 * Unit tests for the WCAG level the capability keeps in appconfig.
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V.
 *
 * @spec openspec/specs/theming-capability/spec.md
 */

declare(strict_types=1);

namespace OCA\Thematiq\Tests\Unit;

use OCA\Thematiq\Capabilities;
use OCA\Thematiq\Service\DesignSystemService;
use OCA\Thematiq\Service\ShippedTokenSetAuditService;
use OCP\App\IAppManager;
use OCP\ICache;
use OCP\ICacheFactory;
use OCP\IConfig;
use OCP\IURLGenerator;
use PHPUnit\Framework\TestCase;

/**
 * Without a distributed cache Nextcloud hands out a NullCache; the active
 * shipped set's level must then come from appconfig on the next request,
 * not from a new contrast audit.
 */
class CapabilitiesStoredWcagLevelTest extends TestCase {

	/**
	 * Temporary app root holding the three audit input files.
	 *
	 * @var string
	 */
	private string $appPath = '';

	/**
	 * Appconfig values shared by every "request" in one test.
	 *
	 * @var array<string, string>
	 */
	private array $appConfig = [];

	/**
	 * Audits run so far.
	 *
	 * @var integer
	 */
	private int $audits = 0;

	/**
	 * Create the app root with the files the audit reads.
	 *
	 * @return void
	 */
	protected function setUp(): void {
		parent::setUp();
		$this->appPath = sys_get_temp_dir() . '/thematiq-capwcag-' . bin2hex(random_bytes(4));
		mkdir($this->appPath . '/css/systems/nldesign', 0777, true);
		mkdir($this->appPath . '/css/tokens', 0777, true);
		file_put_contents($this->appPath . '/css/systems/nldesign/defaults.css', ':root{--a:#000;}');
		file_put_contents($this->appPath . '/css/public-bridge.css', ':root{--b:#fff;}');
		file_put_contents($this->appPath . '/css/tokens/rijkshuisstijl.css', ':root{--c:#123;}');
		$this->appConfig = ['token_set' => 'rijkshuisstijl'];
		$this->audits = 0;
	}//end setUp()

	/**
	 * Remove the app root.
	 *
	 * @return void
	 */
	protected function tearDown(): void {
		foreach (['css/systems/nldesign/defaults.css', 'css/public-bridge.css', 'css/tokens/rijkshuisstijl.css'] as $file) {
			@unlink($this->appPath . '/' . $file);
		}

		foreach (['css/systems/nldesign', 'css/systems', 'css/tokens', 'css', ''] as $dir) {
			@rmdir($this->appPath . '/' . $dir);
		}

		parent::tearDown();
	}//end tearDown()

	/**
	 * One request's Capabilities, with a cache that keeps nothing.
	 *
	 * @param string $tokenSetId The set the manifest answers for.
	 * @param string $verdict The audit verdict.
	 *
	 * @return Capabilities
	 */
	private function request(string $tokenSetId = 'rijkshuisstijl', string $verdict = 'pass'): Capabilities {
		$config = $this->createMock(originalClassName: IConfig::class);
		$config->method('getAppValue')->willReturnCallback(
			fn (string $appName, string $key, $default = '') => ($this->appConfig[$key] ?? $default)
		);
		$config->method('setAppValue')->willReturnCallback(
			function (string $appName, string $key, $value): void {
				$this->appConfig[$key] = (string)$value;
			}
		);

		$appManager = $this->createMock(originalClassName: IAppManager::class);
		$appManager->method('getAppVersion')->willReturn('3.4.0');
		$appManager->method('getAppPath')->willReturn($this->appPath);

		$designSystemService = $this->createMock(originalClassName: DesignSystemService::class);
		$designSystemService->method('getTokenSetMeta')->willReturn(
			['id' => $tokenSetId, 'design_system' => 'nldesign', 'theming' => []]
		);
		$designSystemService->method('resolveActiveIconPacks')->willReturn([]);

		$auditService = $this->createMock(originalClassName: ShippedTokenSetAuditService::class);
		$auditService->method('auditSet')->willReturnCallback(
			function () use ($verdict): array {
				$this->audits++;
				return ['verdict' => $verdict];
			}
		);

		$nullCache = $this->createMock(originalClassName: ICache::class);
		$nullCache->method('get')->willReturn(null);
		$cacheFactory = $this->createMock(originalClassName: ICacheFactory::class);
		$cacheFactory->method('createDistributed')->willReturn($nullCache);

		return new Capabilities(
			config: $config,
			appManager: $appManager,
			urlGenerator: $this->createMock(originalClassName: IURLGenerator::class),
			designSystemService: $designSystemService,
			auditService: $auditService,
			cacheFactory: $cacheFactory
		);
	}//end request()

	/**
	 * The second request reads the level the first one measured.
	 *
	 * @return void
	 */
	public function testTheNextRequestReadsTheStoredLevel(): void {
		$this->assertSame(expected: 'AA', actual: $this->request()->getCapabilities()['nldesign']['wcagLevel']);
		$this->assertSame(expected: 1, actual: $this->audits);

		$this->assertSame(expected: 'AA', actual: $this->request()->getCapabilities()['nldesign']['wcagLevel']);
		$this->assertSame(expected: 1, actual: $this->audits, message: 'the second request must not audit again');
	}//end testTheNextRequestReadsTheStoredLevel()

	/**
	 * A changed input file means a new measurement.
	 *
	 * @return void
	 */
	public function testAChangedSetFileIsMeasuredAgain(): void {
		$this->request()->getCapabilities();
		file_put_contents($this->appPath . '/css/tokens/rijkshuisstijl.css', ':root{--c:#123456;}');
		clearstatcache();

		$this->assertSame(expected: 'fail', actual: $this->request(verdict: 'fail')->getCapabilities()['nldesign']['wcagLevel']);
		$this->assertSame(expected: 2, actual: $this->audits);
	}//end testAChangedSetFileIsMeasuredAgain()

	/**
	 * Another active set does not read the previous set's level.
	 *
	 * @return void
	 */
	public function testAnotherSetIsMeasuredAgain(): void {
		$this->request()->getCapabilities();
		$this->appConfig['token_set'] = 'other';

		$this->assertSame(expected: 'fail', actual: $this->request(tokenSetId: 'other', verdict: 'fail')->getCapabilities()['nldesign']['wcagLevel']);
		$this->assertSame(expected: 2, actual: $this->audits);
	}//end testAnotherSetIsMeasuredAgain()

	/**
	 * A custom set keeps the cache-only path: nothing is stored.
	 *
	 * @return void
	 */
	public function testACustomSetIsNotStored(): void {
		$this->appConfig['token_set'] = 'custom-blue';
		$this->request(tokenSetId: 'custom-blue')->getCapabilities();
		$this->request(tokenSetId: 'custom-blue')->getCapabilities();

		$this->assertSame(expected: 2, actual: $this->audits);
		$this->assertArrayNotHasKey(key: 'capability_wcag_level', array: $this->appConfig);
	}//end testACustomSetIsNotStored()

	/**
	 * A damaged or foreign stored value is ignored, not reported.
	 *
	 * @return void
	 */
	public function testADamagedStoredValueIsIgnored(): void {
		$this->request()->getCapabilities();
		$stored = json_decode($this->appConfig['capability_wcag_level'], true);
		$this->appConfig['capability_wcag_level'] = json_encode(['key' => $stored['key'], 'level' => 'perfect']);

		$this->assertSame(expected: 'AA', actual: $this->request()->getCapabilities()['nldesign']['wcagLevel']);
		$this->assertSame(expected: 2, actual: $this->audits);

		$this->appConfig['capability_wcag_level'] = 'not json';
		$this->assertSame(expected: 'AA', actual: $this->request()->getCapabilities()['nldesign']['wcagLevel']);
		$this->assertSame(expected: 3, actual: $this->audits);
	}//end testADamagedStoredValueIsIgnored()
}//end class
