<?php

/**
 * Unit tests for TokenSetCatalogueLevel, which gives the WCAG level of one catalogue entry
 * from the app-data store when it can, and measures it when it must.
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V.
 *
 * @spec openspec/specs/token-sets/spec.md
 */

declare(strict_types=1);

namespace OCA\Thematiq\Tests\Unit\Service;

use OCA\Thematiq\Service\AuditWarningsStore;
use OCA\Thematiq\Service\ShippedTokenSetAuditService;
use OCA\Thematiq\Service\TokenSetAudits;
use OCA\Thematiq\Service\TokenSetCatalogueLevel;
use OCA\Thematiq\Service\TokenSetFiles;
use OCP\App\IAppManager;
use OCP\ICache;
use PHPUnit\Framework\MockObject\MockObject;
use PHPUnit\Framework\TestCase;

/**
 * A shipped set reads back its stored level before measuring; an uploaded set or a missing store measures.
 */
class TokenSetCatalogueLevelTest extends TestCase {

	/**
	 * The audit that measures a level.
	 *
	 * @var ShippedTokenSetAuditService&MockObject
	 */
	private ShippedTokenSetAuditService&MockObject $audit;

	/**
	 * The app-data store of kept levels.
	 *
	 * @var AuditWarningsStore&MockObject
	 */
	private AuditWarningsStore&MockObject $store;

	/**
	 * The app manager that names the app version.
	 *
	 * @var IAppManager&MockObject
	 */
	private IAppManager&MockObject $appManager;

	/**
	 * Build the doubles.
	 *
	 * @return void
	 */
	protected function setUp(): void {
		parent::setUp();
		$this->audit      = $this->createMock(type: ShippedTokenSetAuditService::class);
		$this->store      = $this->createMock(type: AuditWarningsStore::class);
		$this->appManager = $this->createMock(type: IAppManager::class);
		$this->appManager->method('getAppVersion')->willReturn('1.0.0');
	}//end setUp()

	/**
	 * The level reader, with or without the app-data store.
	 *
	 * @param bool $withStore Whether the audits hold a store.
	 *
	 * @return TokenSetCatalogueLevel
	 */
	private function reader(bool $withStore = true): TokenSetCatalogueLevel {
		$stored = null;
		if ($withStore === true) {
			$stored = $this->store;
		}

		return new TokenSetCatalogueLevel(
			audits: new TokenSetAudits(audit: $this->audit, stored: $stored),
			setFiles: new TokenSetFiles(appManager: $this->appManager),
			wcagCache: $this->createStub(type: ICache::class)
		);
	}//end reader()

	/**
	 * A shipped set whose level the store holds is answered from it, without measuring.
	 *
	 * @return void
	 */
	public function testAStoredLevelIsReadBackWithoutMeasuring(): void {
		$this->store->method('get')->willReturn(['AAA']);
		$this->audit->expects($this->never())->method('computeCachedWcagLevel');
		$this->store->expects($this->never())->method('put');

		$level = $this->reader()->level(appPath: '/app', entry: ['id' => 'rijkshuisstijl']);

		$this->assertSame(expected: 'AAA', actual: $level);
	}//end testAStoredLevelIsReadBackWithoutMeasuring()

	/**
	 * A shipped set missing from the store is measured, and the level is kept under a key naming the set.
	 *
	 * @return void
	 */
	public function testAMissIsMeasuredAndKept(): void {
		$entry = ['id' => 'rijkshuisstijl', 'design_system' => 'nldesign'];
		$this->store->method('get')->willReturn(null);
		$this->audit->expects($this->once())->method('computeCachedWcagLevel')->willReturn('AA');
		$this->store->expects($this->once())
			->method('put')
			->with($this->matchesRegularExpression(pattern: '/^wcag-rijkshuisstijl-[0-9a-f]{32}$/'), ['AA']);

		$level = $this->reader()->level(appPath: '/app', entry: $entry);

		$this->assertSame(expected: 'AA', actual: $level);
	}//end testAMissIsMeasuredAndKept()

	/**
	 * A set that has no level is answered null and nothing is kept for it.
	 *
	 * @return void
	 */
	public function testASetWithoutALevelKeepsNothing(): void {
		$this->store->method('get')->willReturn(null);
		$this->audit->method('computeCachedWcagLevel')->willReturn(null);
		$this->store->expects($this->never())->method('put');

		$this->assertNull(actual: $this->reader()->level(appPath: '/app', entry: ['id' => 'plain']));
	}//end testASetWithoutALevelKeepsNothing()

	/**
	 * An uploaded set, by its flag or by its id, is measured every time and never touches the store.
	 *
	 * @return void
	 */
	public function testAnUploadedSetIsMeasuredAndNeverStored(): void {
		$this->store->expects($this->never())->method('get');
		$this->store->expects($this->never())->method('put');
		$this->audit->expects($this->exactly(count: 2))->method('computeCachedWcagLevel')->willReturn('fail');

		$reader = $this->reader();

		$this->assertSame(expected: 'fail', actual: $reader->level(appPath: '/app', entry: ['id' => 'mine', 'custom' => true]));
		$this->assertSame(expected: 'fail', actual: $reader->level(appPath: '/app', entry: ['id' => 'custom-brand']));
	}//end testAnUploadedSetIsMeasuredAndNeverStored()

	/**
	 * Without an app-data store a shipped set is measured and nothing is kept.
	 *
	 * @return void
	 */
	public function testWithoutAStoreTheSetIsMeasured(): void {
		$this->audit->expects($this->once())->method('computeCachedWcagLevel')->willReturn('AAA');

		$level = $this->reader(withStore: false)->level(appPath: '/app', entry: ['id' => 'rijkshuisstijl']);

		$this->assertSame(expected: 'AAA', actual: $level);
	}//end testWithoutAStoreTheSetIsMeasured()

	/**
	 * The stored key changes with the entry, so an edited catalogue entry is measured again.
	 *
	 * @return void
	 */
	public function testTheKeyChangesWithTheEntry(): void {
		$keys = [];
		$this->store->method('get')->willReturnCallback(
			function (string $appPath, string $key) use (&$keys) {
				$keys[] = $key;

				return null;
			}
		);
		$this->audit->method('computeCachedWcagLevel')->willReturn('AA');

		$reader = $this->reader();
		$reader->level(appPath: '/app', entry: ['id' => 'x', 'name' => 'One']);
		$reader->level(appPath: '/app', entry: ['id' => 'x', 'name' => 'Two']);
		$reader->level(appPath: '/app', entry: ['id' => 'x', 'name' => 'One']);

		$this->assertNotSame(expected: $keys[0], actual: $keys[1]);
		$this->assertSame(expected: $keys[0], actual: $keys[2]);
	}//end testTheKeyChangesWithTheEntry()
}
