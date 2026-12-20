<?php

/**
 * Unit tests for the catalogue WCAG levels kept in app data behind the distributed cache.
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V.
 *
 * @spec openspec/specs/token-sets/spec.md
 */

declare(strict_types=1);

namespace OCA\Thematiq\Tests\Unit\Service;

use OCA\Thematiq\Controller\CatalogController;
use OCA\Thematiq\Service\AuditWarningsStore;
use OCA\Thematiq\Service\ShippedTokenSetAuditService;
use OCA\Thematiq\Service\TokenSetAudits;
use OCA\Thematiq\Service\TokenSetFiles;
use OCA\Thematiq\Service\TokenSetFontAuditService;
use OCA\Thematiq\Service\TokenSetRuntime;
use OCA\Thematiq\Service\TokenSetService;
use OCA\Thematiq\Service\TokenSetVocabularyAuditService;
use OCP\App\IAppManager;
use OCP\AppFramework\Http;
use OCP\ICache;
use OCP\ICacheFactory;
use OCP\IConfig;
use OCP\IRequest;
use PHPUnit\Framework\TestCase;
use Psr\Log\LoggerInterface;

/**
 * Without a distributed cache, the public catalogue takes a shipped set's
 * WCAG level from app data instead of measuring every set on every read.
 */
class TokenSetServiceStoredWcagLevelTest extends TestCase {

	/**
	 * The temp app directory standing in for the app path.
	 *
	 * @var string
	 */
	private string $appDir;

	/**
	 * How often a WCAG level was measured.
	 *
	 * @var integer
	 */
	private int $measured = 0;

	/**
	 * The level the measurement answers.
	 *
	 * @var string|null
	 */
	private ?string $level = 'AA';

	/**
	 * What the app data store holds, by key.
	 *
	 * @var array<string, array<int, mixed>>
	 */
	private array $held = [];

	/**
	 * How often the store was written.
	 *
	 * @var integer
	 */
	private int $writes = 0;

	/**
	 * Set up a temp app dir with one shipped set.
	 *
	 * @return void
	 */
	protected function setUp(): void {
		parent::setUp();

		$this->appDir = sys_get_temp_dir() . '/thematiq-stored-wcag-' . uniqid();
		mkdir($this->appDir . '/css/tokens', 0777, true);
		file_put_contents(
			$this->appDir . '/token-sets.json',
			json_encode([['id' => 'utrecht', 'name' => 'Gemeente Utrecht', 'design_system' => 'nldesign']])
		);
		file_put_contents($this->appDir . '/css/tokens/utrecht.css', ':root { --nldesign-color-primary: #007bc7; }');
	}//end setUp()

	/**
	 * Remove the temp app dir after each test.
	 *
	 * @return void
	 */
	protected function tearDown(): void {
		@unlink($this->appDir . '/css/tokens/utrecht.css');
		@unlink($this->appDir . '/token-sets.json');
		@rmdir($this->appDir . '/css/tokens');
		@rmdir($this->appDir . '/css');
		@rmdir($this->appDir);
		parent::tearDown();
	}//end tearDown()

	/**
	 * A service as one request builds it: empty caches, the shared app data store.
	 *
	 * @param bool $withStore Whether the app data store is wired.
	 *
	 * @return TokenSetService The service.
	 */
	private function service(bool $withStore = true): TokenSetService {
		$appManager = $this->createMock(originalClassName: IAppManager::class);
		$appManager->method('getAppPath')->willReturn($this->appDir);
		$appManager->method('getAppVersion')->willReturn('1.0.0');

		$config = $this->createMock(originalClassName: IConfig::class);
		$config->method('getAppValue')->willReturnCallback(
			fn (string $app, string $key, $default = '') => $default
		);

		// No memcache configured: both caches are NullCache-like.
		$cacheFactory = $this->createMock(originalClassName: ICacheFactory::class);
		$cacheFactory->method('createDistributed')->willReturn($this->createMock(originalClassName: ICache::class));
		$cacheFactory->method('createLocal')->willReturn($this->createMock(originalClassName: ICache::class));

		$stored = $this->createMock(originalClassName: AuditWarningsStore::class);
		$stored->method('get')->willReturnCallback(fn (string $appPath, string $key): ?array => ($this->held[$key] ?? null));
		$stored->method('put')->willReturnCallback(
			function (string $key, array $warnings): void {
				$this->held[$key] = $warnings;
			}
		);
		$stored->method('write')->willReturnCallback(
			function (): void {
				$this->writes++;
			}
		);

		$audit = $this->createMock(originalClassName: ShippedTokenSetAuditService::class);
		$audit->method('warningsFor')->willReturn([]);
		$audit->method('computeCachedWcagLevel')->willReturnCallback(
			function (): ?string {
				$this->measured++;
				return $this->level;
			}
		);

		$vocabularyAudit = $this->createMock(originalClassName: TokenSetVocabularyAuditService::class);
		$vocabularyAudit->method('warningsFor')->willReturn([]);
		$fontAudit = $this->createMock(originalClassName: TokenSetFontAuditService::class);
		$fontAudit->method('warningsFor')->willReturn([]);

		$kept = null;
		if ($withStore === true) {
			$kept = $stored;
		}

		return new TokenSetService(
			setFiles: new TokenSetFiles(appManager: $appManager),
			runtime: new TokenSetRuntime(
				config: $config,
				cacheFactory: $cacheFactory,
				logger: $this->createMock(originalClassName: LoggerInterface::class)
			),
			audits: new TokenSetAudits(
				audit: $audit,
				vocabularyAudit: $vocabularyAudit,
				fontAudit: $fontAudit,
				stored: $kept
			)
		);
	}//end service()

	/**
	 * The level is measured once, kept, and a later request reads it from app data.
	 *
	 * @return void
	 */
	public function testLevelIsMeasuredOnceAndThenReadFromAppData(): void {
		$first = $this->service()->getPublicCatalogue();
		$second = $this->service()->getPublicCatalogue();

		$this->assertSame(expected: 1, actual: $this->measured);
		$this->assertSame(expected: 'AA', actual: $first[0]['wcagLevel']);
		$this->assertSame(expected: $first, actual: $second);
		$this->assertGreaterThan(expected: 0, actual: $this->writes);
		$levels = array_filter($this->held, fn (string $key): bool => str_starts_with($key, 'wcag-utrecht-'), ARRAY_FILTER_USE_KEY);
		$this->assertSame(expected: [['AA']], actual: array_values($levels));
	}//end testLevelIsMeasuredOnceAndThenReadFromAppData()

	/**
	 * A changed entry (a manifest edit) has a new key, so its level is measured again.
	 *
	 * @return void
	 */
	public function testChangedEntryIsMeasuredAgain(): void {
		$this->service()->getPublicCatalogue();
		file_put_contents(
			$this->appDir . '/token-sets.json',
			json_encode([['id' => 'utrecht', 'name' => 'Utrecht', 'design_system' => 'nldesign']])
		);
		$this->level = 'AAA';

		$catalogue = $this->service()->getPublicCatalogue();

		$this->assertSame(expected: 2, actual: $this->measured);
		$this->assertSame(expected: 'AAA', actual: $catalogue[0]['wcagLevel']);
	}//end testChangedEntryIsMeasuredAgain()

	/**
	 * A set without a level is not stored, and is asked again as before.
	 *
	 * @return void
	 */
	public function testNoLevelIsNotStored(): void {
		$this->level = null;

		$this->service()->getPublicCatalogue();
		$catalogue = $this->service()->getPublicCatalogue();

		$this->assertSame(expected: 2, actual: $this->measured);
		$this->assertNull(actual: $catalogue[0]['wcagLevel']);
		$this->assertSame(expected: [], actual: array_filter($this->held, fn (string $key): bool => str_starts_with($key, 'wcag-'), ARRAY_FILTER_USE_KEY));
	}//end testNoLevelIsNotStored()

	/**
	 * A sub-AA entry stays in the public catalogue with its level and nothing that forbids selecting it,
	 * and the endpoint a leaf app reads hands it on as it is.
	 *
	 * @return void
	 */
	public function testASubAaEntryIsStillListedAndSelectable(): void {
		$this->level = 'fail';

		$catalogue = $this->service()->getPublicCatalogue();

		$this->assertCount(expectedCount: 1, haystack: $catalogue);
		$this->assertSame(expected: 'utrecht', actual: $catalogue[0]['id']);
		$this->assertSame(expected: 'fail', actual: $catalogue[0]['wcagLevel']);
		$this->assertSame(expected: ['id', 'name', 'design_system', 'theming', 'wcagLevel'], actual: array_keys($catalogue[0]));

		$controller = new CatalogController(
			appName: 'thematiq',
			request: $this->createMock(originalClassName: IRequest::class),
			tokenSetService: $this->service()
		);
		$response = $controller->tokenSets();
		$this->assertSame(expected: Http::STATUS_OK, actual: $response->getStatus());
		$this->assertSame(expected: ['tokenSets' => $catalogue], actual: $response->getData());
	}//end testASubAaEntryIsStillListedAndSelectable()

	/**
	 * Without the app data store the level comes from the cache path alone, as before.
	 *
	 * @return void
	 */
	public function testWithoutStoreEveryReadMeasures(): void {
		$this->service(withStore: false)->getPublicCatalogue();
		$this->service(withStore: false)->getPublicCatalogue();

		$this->assertSame(expected: 2, actual: $this->measured);
	}//end testWithoutStoreEveryReadMeasures()
}//end class
