<?php

/**
 * Tests for CachedRuntimeFileStore.
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V.
 *
 * @category  Test
 * @package   OCA\Thematiq
 * @author    Conduction <info@conduction.nl>
 * @copyright 2026 Conduction B.V.
 * @license   EUPL-1.2 https://joinup.ec.europa.eu/collection/eupl/eupl-text-eupl-12
 * @link      https://github.com/ConductionNL/thematiq
 *
 * @spec openspec/specs/runtime-file-storage/spec.md
 */

declare(strict_types=1);

namespace OCA\Thematiq\Tests\Unit\Service\RuntimeFile;

use OCA\Thematiq\Service\RuntimeFile\AppDataRuntimeFileStore;
use OCA\Thematiq\Service\RuntimeFile\CachedRuntimeFileStore;
use OCP\ICache;
use OCP\ICacheFactory;
use PHPUnit\Framework\MockObject\MockObject;
use PHPUnit\Framework\TestCase;
use RuntimeException;

/**
 * The existence answers come from the shared cache until a write or delete
 * through the store starts a new generation; without a cache nothing changes.
 *
 * @spec openspec/specs/runtime-file-storage/spec.md
 */
final class CachedRuntimeFileStoreTest extends TestCase {

	/**
	 * The shared cache, as an array.
	 *
	 * @var array<string, mixed>
	 */
	private array $shared = [];

	/**
	 * A cache over {@see self::$shared}, as two servers sharing Redis see it.
	 *
	 * @return ICache
	 */
	private function sharedCache(): ICache {
		$cache = $this->createMock(ICache::class);
		$cache->method('get')->willReturnCallback(fn (string $key) => $this->shared[$key] ?? null);
		$cache->method('set')->willReturnCallback(function (string $key, $value): bool {
			$this->shared[$key] = $value;
			return true;
		});

		return $cache;
	}//end sharedCache()

	/**
	 * A factory that hands out the shared cache, or none.
	 *
	 * @param bool $available Whether the instance has a cache.
	 *
	 * @return ICacheFactory
	 */
	private function factory(bool $available = true): ICacheFactory {
		$factory = $this->createMock(ICacheFactory::class);
		$factory->method('isAvailable')->willReturn($available);
		$factory->method('createDistributed')->willReturnCallback(fn (): ICache => $this->sharedCache());

		return $factory;
	}//end factory()

	/**
	 * An inner store whose files are the given names.
	 *
	 * @param array<string, bool> $files Existence by name, changed by write and delete.
	 * @param int                 $asked Counts the existence questions the store answered.
	 *
	 * @return AppDataRuntimeFileStore&MockObject
	 */
	private function inner(array &$files, int &$asked = 0): AppDataRuntimeFileStore {
		$store = $this->createMock(AppDataRuntimeFileStore::class);
		$store->method('exists')->willReturnCallback(static function (string $name) use (&$files, &$asked): bool {
			$asked++;
			return ($files[$name] ?? false) === true;
		});
		$store->method('write')->willReturnCallback(static function (string $name) use (&$files): void {
			$files[$name] = true;
		});
		$store->method('delete')->willReturnCallback(static function (string $name) use (&$files): void {
			unset($files[$name]);
		});

		return $store;
	}//end inner()

	/**
	 * A second request on the same or another server reads the answer from the cache.
	 *
	 * @return void
	 */
	public function testASecondRequestReadsTheAnswerFromTheCache(): void {
		$files = ['css/custom.css' => true];
		$asked = 0;
		$inner = $this->inner(files: $files, asked: $asked);

		$first = new CachedRuntimeFileStore(store: $inner, cacheFactory: $this->factory());
		self::assertTrue($first->exists(name: 'css/custom.css'));
		self::assertFalse($first->exists(name: 'css/tokens/override.css'));

		$second = new CachedRuntimeFileStore(store: $inner, cacheFactory: $this->factory());
		self::assertTrue($second->exists(name: 'css/custom.css'));
		self::assertFalse($second->exists(name: 'css/tokens/override.css'));
		self::assertSame(2, $asked, 'the second request asks the store nothing');
	}//end testASecondRequestReadsTheAnswerFromTheCache()

	/**
	 * A write or delete through the store shows on the next request, on another server too.
	 *
	 * @return void
	 */
	public function testAWriteOrDeleteShowsOnTheNextRequest(): void {
		$files = [];
		$inner = $this->inner(files: $files);

		$reader = new CachedRuntimeFileStore(store: $inner, cacheFactory: $this->factory());
		self::assertFalse($reader->exists(name: 'css/custom.css'));

		$writer = new CachedRuntimeFileStore(store: $inner, cacheFactory: $this->factory());
		$writer->write(name: 'css/custom.css', content: ':root{}');
		self::assertTrue($writer->exists(name: 'css/custom.css'));

		$next = new CachedRuntimeFileStore(store: $inner, cacheFactory: $this->factory());
		self::assertTrue($next->exists(name: 'css/custom.css'));

		$writer->delete(name: 'css/custom.css');
		$after = new CachedRuntimeFileStore(store: $inner, cacheFactory: $this->factory());
		self::assertFalse($after->exists(name: 'css/custom.css'));
	}//end testAWriteOrDeleteShowsOnTheNextRequest()

	/**
	 * A failed write still starts a new generation, so a partial write is never hidden.
	 *
	 * @return void
	 */
	public function testAFailedWriteStillStartsANewGeneration(): void {
		$files = [];
		$inner = $this->inner(files: $files);
		$store = new CachedRuntimeFileStore(store: $inner, cacheFactory: $this->factory());
		self::assertFalse($store->exists(name: 'css/custom.css'));
		$before = $this->shared['generation'];

		$failing = $this->createMock(AppDataRuntimeFileStore::class);
		$failing->method('write')->willThrowException(new RuntimeException('disk full'));
		$writer = new CachedRuntimeFileStore(store: $failing, cacheFactory: $this->factory());
		try {
			$writer->write(name: 'css/custom.css', content: ':root{}');
			self::fail('the write error must reach the caller');
		} catch (RuntimeException $e) {
			self::assertSame('disk full', $e->getMessage());
		}

		self::assertNotSame($before, $this->shared['generation']);
	}//end testAFailedWriteStillStartsANewGeneration()

	/**
	 * Without a cache every question goes to the store.
	 *
	 * @return void
	 */
	public function testWithoutACacheEveryQuestionGoesToTheStore(): void {
		$files = ['css/custom.css' => true];
		$asked = 0;
		$inner = $this->inner(files: $files, asked: $asked);

		$store = new CachedRuntimeFileStore(store: $inner, cacheFactory: $this->factory(available: false));
		self::assertTrue($store->exists(name: 'css/custom.css'));
		self::assertTrue($store->exists(name: 'css/custom.css'));
		self::assertSame(2, $asked);
		self::assertSame([], $this->shared);
	}//end testWithoutACacheEveryQuestionGoesToTheStore()

	/**
	 * Reads, listings and revisions always go to the store.
	 *
	 * @return void
	 */
	public function testReadsListingsAndRevisionsGoToTheStore(): void {
		$inner = $this->createMock(AppDataRuntimeFileStore::class);
		$inner->expects($this->once())->method('read')->with('css/custom.css')->willReturn(':root{}');
		$inner->expects($this->once())->method('listDirectory')->with('css/tokens')->willReturn(['css/tokens/a.css']);
		$inner->expects($this->once())->method('revision')->with('css/custom.css')->willReturn('12:7');

		$store = new CachedRuntimeFileStore(store: $inner, cacheFactory: $this->factory());
		self::assertSame(':root{}', $store->read(name: 'css/custom.css'));
		self::assertSame(['css/tokens/a.css'], $store->listDirectory(directory: 'css/tokens'));
		self::assertSame('12:7', $store->revision(name: 'css/custom.css'));
	}//end testReadsListingsAndRevisionsGoToTheStore()
}//end class
