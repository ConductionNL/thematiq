<?php

/**
 * Unit tests for TokenSetShippedWarnings, which answers a shipped set's warnings from cache, store or a fresh audit.
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V.
 *
 * @spec openspec/specs/token-sets/spec.md
 */

declare(strict_types=1);

namespace OCA\Thematiq\Tests\Unit\Service;

use OCA\Thematiq\Service\AuditWarningsStore;
use OCA\Thematiq\Service\ListedTokenSet;
use OCA\Thematiq\Service\ShippedTokenSetAuditService;
use OCA\Thematiq\Service\TokenSetAudits;
use OCA\Thematiq\Service\TokenSetFiles;
use OCA\Thematiq\Service\TokenSetFontAuditService;
use OCA\Thematiq\Service\TokenSetShippedWarnings;
use OCA\Thematiq\Service\TokenSetVocabularyAuditService;
use OCA\Thematiq\Service\TokenSetWarningsCache;
use OCP\App\IAppManager;
use OCP\ICache;
use PHPUnit\Framework\Attributes\CoversClass;
use PHPUnit\Framework\Attributes\UsesClass;
use PHPUnit\Framework\MockObject\MockObject;
use PHPUnit\Framework\TestCase;

/**
 * The cache answers first, then the stored audit, and only then the three audits run, in order.
 *
 * @spec openspec/specs/token-sets/spec.md
 */
#[CoversClass(TokenSetShippedWarnings::class)]
#[UsesClass(TokenSetWarningsCache::class)]
#[UsesClass(TokenSetAudits::class)]
#[UsesClass(TokenSetFiles::class)]
#[UsesClass(ListedTokenSet::class)]
final class TokenSetShippedWarningsTest extends TestCase {

	/**
	 * The memory cache double.
	 *
	 * @var ICache&MockObject
	 */
	private ICache&MockObject $cache;

	/**
	 * The contrast audit double.
	 *
	 * @var ShippedTokenSetAuditService&MockObject
	 */
	private ShippedTokenSetAuditService&MockObject $contrast;

	/**
	 * The vocabulary audit double.
	 *
	 * @var TokenSetVocabularyAuditService&MockObject
	 */
	private TokenSetVocabularyAuditService&MockObject $vocabulary;

	/**
	 * The font audit double.
	 *
	 * @var TokenSetFontAuditService&MockObject
	 */
	private TokenSetFontAuditService&MockObject $font;

	/**
	 * Create the doubles.
	 *
	 * @return void
	 */
	protected function setUp(): void {
		$this->cache      = $this->createMock(type: ICache::class);
		$this->contrast   = $this->createMock(type: ShippedTokenSetAuditService::class);
		$this->vocabulary = $this->createMock(type: TokenSetVocabularyAuditService::class);
		$this->font       = $this->createMock(type: TokenSetFontAuditService::class);
	}//end setUp()

	/**
	 * The service over the doubles, with or without a stored audit.
	 *
	 * @param AuditWarningsStore|null $stored The stored audit, or null when there is none.
	 *
	 * @return TokenSetShippedWarnings
	 */
	private function service(?AuditWarningsStore $stored): TokenSetShippedWarnings {
		$appManager = $this->createStub(type: IAppManager::class);
		$appManager->method('getAppVersion')->willReturn('1.0.0');

		return new TokenSetShippedWarnings(
			cache: new TokenSetWarningsCache(setFiles: new TokenSetFiles(appManager: $appManager), cache: $this->cache),
			audits: new TokenSetAudits(
				audit: $this->contrast,
				vocabularyAudit: $this->vocabulary,
				fontAudit: $this->font,
				stored: $stored
			)
		);
	}//end service()

	/**
	 * A shipped set as the list builds it.
	 *
	 * @return ListedTokenSet
	 */
	private function set(): ListedTokenSet {
		return new ListedTokenSet(
			id: 'zuiddrecht',
			appPath: '/nonexistent/thematiq',
			meta: ['name' => 'Zuiddrecht'],
			entry: ['design_system' => 'nldesign', 'theming' => ['primary' => '#154273']]
		);
	}//end set()

	/**
	 * Expect none of the three audits to run.
	 *
	 * @return void
	 */
	private function expectNoAudit(): void {
		$this->contrast->expects($this->never())->method('warningsFor');
		$this->vocabulary->expects($this->never())->method('warningsFor');
		$this->font->expects($this->never())->method('warningsFor');
	}//end expectNoAudit()

	/**
	 * A cache hit is answered as is and kept in the stored audit, without auditing.
	 *
	 * @return void
	 */
	public function testACacheHitIsAnsweredAndKept(): void {
		$cached = [['code' => 'contrast', 'message' => 'low']];
		$this->cache->expects($this->once())->method('get')->willReturn($cached);
		$this->cache->expects($this->never())->method('set');
		$this->expectNoAudit();

		$stored = $this->createMock(type: AuditWarningsStore::class);
		$stored->expects($this->once())->method('keep')->with($this->stringStartsWith(prefix: 'zuiddrecht-'), $cached);
		$stored->expects($this->never())->method('put');

		$this->assertSame(expected: $cached, actual: $this->service(stored: $stored)->warnings(set: $this->set()));
	}//end testACacheHitIsAnsweredAndKept()

	/**
	 * On a cache miss the stored audit answers, and its answer is cached, without auditing.
	 *
	 * @return void
	 */
	public function testAStoredAuditAnswersACacheMissAndIsCached(): void {
		$fromStore = [['code' => 'font', 'message' => 'remote']];
		$this->cache->method('get')->willReturn(null);
		$this->cache->expects($this->once())->method('set')->with($this->stringStartsWith(prefix: 'zuiddrecht-'), $fromStore);
		$this->expectNoAudit();

		$stored = $this->createMock(type: AuditWarningsStore::class);
		$stored->expects($this->once())->method('get')
			->with('/nonexistent/thematiq', $this->stringStartsWith(prefix: 'zuiddrecht-'))
			->willReturn($fromStore);
		$stored->expects($this->never())->method('put');

		$this->assertSame(expected: $fromStore, actual: $this->service(stored: $stored)->warnings(set: $this->set()));
	}//end testAStoredAuditAnswersACacheMissAndIsCached()

	/**
	 * With nothing cached or stored the three audits run, in order, and the result is stored and cached.
	 *
	 * @return void
	 */
	public function testWithNothingKnownTheAuditsRunInOrderAndAreKept(): void {
		$this->cache->method('get')->willReturn(null);
		$this->contrast->expects($this->once())->method('warningsFor')
			->with('/nonexistent/thematiq', 'zuiddrecht', 'nldesign', ['primary' => '#154273'])
			->willReturn([['code' => 'contrast']]);
		$this->vocabulary->expects($this->once())->method('warningsFor')
			->with('/nonexistent/thematiq', 'zuiddrecht', ['name' => 'Zuiddrecht'])
			->willReturn([['code' => 'vocabulary']]);
		$this->font->expects($this->once())->method('warningsFor')
			->with('/nonexistent/thematiq', 'zuiddrecht', ['name' => 'Zuiddrecht'])
			->willReturn([['code' => 'font']]);

		$expected = [['code' => 'contrast'], ['code' => 'vocabulary'], ['code' => 'font']];
		$this->cache->expects($this->once())->method('set')->with($this->anything(), $expected);
		$stored = $this->createMock(type: AuditWarningsStore::class);
		$stored->method('get')->willReturn(null);
		$stored->expects($this->once())->method('put')->with($this->stringStartsWith(prefix: 'zuiddrecht-'), $expected);

		$this->assertSame(expected: $expected, actual: $this->service(stored: $stored)->warnings(set: $this->set()));
	}//end testWithNothingKnownTheAuditsRunInOrderAndAreKept()

	/**
	 * Without a stored audit a cache miss still audits and caches the result.
	 *
	 * @return void
	 */
	public function testWithoutAStoreACacheMissAuditsAndCaches(): void {
		$this->cache->method('get')->willReturn(null);
		$this->contrast->expects($this->once())->method('warningsFor')->willReturn([]);
		$this->vocabulary->expects($this->once())->method('warningsFor')->willReturn([]);
		$this->font->expects($this->once())->method('warningsFor')->willReturn([['code' => 'font']]);
		$this->cache->expects($this->once())->method('set')->with($this->anything(), [['code' => 'font']]);

		$this->assertSame(expected: [['code' => 'font']], actual: $this->service(stored: null)->warnings(set: $this->set()));
	}//end testWithoutAStoreACacheMissAuditsAndCaches()
}//end class
