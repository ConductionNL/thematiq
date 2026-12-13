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

use InvalidArgumentException;
use OCA\Thematiq\Service\RuntimeFile\AppDataRuntimeFileStore;
use OCA\Thematiq\Service\RuntimeFile\CachedRuntimeFileStore;
use OCP\ICache;
use OCP\ICacheFactory;
use PHPUnit\Framework\MockObject\MockObject;
use PHPUnit\Framework\TestCase;
use RuntimeException;

/**
 * The existence answers come from the shared cache until a write or delete
 * through the store starts a new generation; without a cache one directory
 * listing per request answers them.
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
		$cache = $this->createMock(originalClassName: ICache::class);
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
		$factory = $this->createMock(originalClassName: ICacheFactory::class);
		$factory->method('isAvailable')->willReturn($available);
		$factory->method('createDistributed')->willReturnCallback(fn (): ICache => $this->sharedCache());

		return $factory;
	}//end factory()

	/**
	 * An inner store whose files are the given names.
	 *
	 * @param array<string, bool> $files Existence by name, changed by write and delete.
	 * @param int $asked Counts the existence questions the store answered.
	 *
	 * @return AppDataRuntimeFileStore&MockObject
	 */
	private function inner(array &$files, int &$asked = 0): AppDataRuntimeFileStore {
		$store = $this->createMock(originalClassName: AppDataRuntimeFileStore::class);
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
		$store->method('listDirectory')->willReturnCallback(static function (string $directory) use (&$files, &$asked): array {
			$asked++;
			$names = [];
			foreach ($files as $name => $present) {
				if ($present === true && dirname($name) === $directory) {
					$names[] = $name;
				}
			}

			sort($names);
			return $names;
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
		self::assertTrue(condition: $first->exists(name: 'css/custom.css'));
		self::assertFalse(condition: $first->exists(name: 'css/tokens/override.css'));

		$second = new CachedRuntimeFileStore(store: $inner, cacheFactory: $this->factory());
		self::assertTrue(condition: $second->exists(name: 'css/custom.css'));
		self::assertFalse(condition: $second->exists(name: 'css/tokens/override.css'));
		self::assertSame(expected: 2, actual: $asked, message: 'the second request asks the store nothing');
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
		self::assertFalse(condition: $reader->exists(name: 'css/custom.css'));

		$writer = new CachedRuntimeFileStore(store: $inner, cacheFactory: $this->factory());
		$writer->write(name: 'css/custom.css', content: ':root{}');
		self::assertTrue(condition: $writer->exists(name: 'css/custom.css'));

		$next = new CachedRuntimeFileStore(store: $inner, cacheFactory: $this->factory());
		self::assertTrue(condition: $next->exists(name: 'css/custom.css'));

		$writer->delete(name: 'css/custom.css');
		$after = new CachedRuntimeFileStore(store: $inner, cacheFactory: $this->factory());
		self::assertFalse(condition: $after->exists(name: 'css/custom.css'));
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
		self::assertFalse(condition: $store->exists(name: 'css/custom.css'));
		$before = $this->shared['generation'];

		$failing = $this->createMock(originalClassName: AppDataRuntimeFileStore::class);
		$failing->method('write')->willThrowException(new RuntimeException('disk full'));
		$writer = new CachedRuntimeFileStore(store: $failing, cacheFactory: $this->factory());
		try {
			$writer->write(name: 'css/custom.css', content: ':root{}');
			self::fail(message: 'the write error must reach the caller');
		} catch (RuntimeException $e) {
			self::assertSame(expected: 'disk full', actual: $e->getMessage());
		}

		self::assertNotSame(expected: $before, actual: $this->shared['generation']);
	}//end testAFailedWriteStillStartsANewGeneration()

	/**
	 * Without a cache one listing per directory answers every question about it in the request.
	 *
	 * @return void
	 */
	public function testWithoutACacheOneListingPerDirectoryAnswers(): void {
		$files = ['img/logos/acme-dark.png' => true, 'css/custom-css.css' => true];
		$asked = 0;
		$inner = $this->inner(files: $files, asked: $asked);

		$store = new CachedRuntimeFileStore(store: $inner, cacheFactory: $this->factory(available: false));
		foreach (['svg', 'png', 'jpg', 'gif', 'webp'] as $extension) {
			self::assertSame(
				expected: $extension === 'png',
				actual: $store->exists(name: 'img/logos/acme-dark.' . $extension),
			);
			self::assertFalse(condition: $store->exists(name: 'img/logos/acme-emblem.' . $extension));
		}

		self::assertTrue(condition: $store->exists(name: 'css/custom-css.css'));
		self::assertTrue(condition: $store->exists(name: 'css/custom-css.css'));
		self::assertSame(expected: 2, actual: $asked, message: 'one listing per directory');
		self::assertSame(expected: [], actual: $this->shared);
	}//end testWithoutACacheOneListingPerDirectoryAnswers()

	/**
	 * Without a cache a write or delete through the store shows at once in the same request.
	 *
	 * @return void
	 */
	public function testWithoutACacheAWriteOrDeleteShowsAtOnce(): void {
		$files = [];
		$inner = $this->inner(files: $files);

		$store = new CachedRuntimeFileStore(store: $inner, cacheFactory: $this->factory(available: false));
		self::assertFalse(condition: $store->exists(name: 'img/logos/acme-dark.svg'));
		$store->write(name: 'img/logos/acme-dark.svg', content: '<svg/>');
		self::assertTrue(condition: $store->exists(name: 'img/logos/acme-dark.svg'));
		$store->delete(name: 'img/logos/acme-dark.svg');
		self::assertFalse(condition: $store->exists(name: 'img/logos/acme-dark.svg'));
	}//end testWithoutACacheAWriteOrDeleteShowsAtOnce()

	/**
	 * Without a cache a name the store would refuse is still refused.
	 *
	 * @return void
	 */
	public function testWithoutACacheANameOutsideThePolicyIsRefused(): void {
		$files = [];
		$inner = $this->inner(files: $files);
		$store = new CachedRuntimeFileStore(store: $inner, cacheFactory: $this->factory(available: false));

		$this->expectException(exception: InvalidArgumentException::class);
		$store->exists(name: 'lib/AppInfo/Application.php');
	}//end testWithoutACacheANameOutsideThePolicyIsRefused()

	/**
	 * A cache factory that throws is treated as no cache: every question goes to the store.
	 *
	 * @return void
	 */
	public function testAFailingCacheFactoryMeansNoCache(): void {
		$files = ['css/custom-css.css' => true];
		$asked = 0;
		$inner = $this->inner(files: $files, asked: $asked);
		$factory = $this->createMock(originalClassName: ICacheFactory::class);
		$factory->method('isAvailable')->willReturn(true);
		$factory->method('createDistributed')->willThrowException(new RuntimeException('redis down'));

		$store = new CachedRuntimeFileStore(store: $inner, cacheFactory: $factory);
		self::assertTrue(condition: $store->exists(name: 'css/custom-css.css'));
		self::assertFalse(condition: $store->exists(name: 'css/custom-overrides.css'));
		self::assertSame(expected: 1, actual: $asked, message: 'the no-cache path: one listing');
	}//end testAFailingCacheFactoryMeansNoCache()

	/**
	 * Reads, listings and revisions always go to the store.
	 *
	 * @return void
	 */
	public function testReadsListingsAndRevisionsGoToTheStore(): void {
		$inner = $this->createMock(originalClassName: AppDataRuntimeFileStore::class);
		$inner->expects($this->once())->method('read')->with('css/custom.css')->willReturn(':root{}');
		$inner->expects($this->once())->method('listDirectory')->with('css/tokens')->willReturn(['css/tokens/a.css']);
		$inner->expects($this->once())->method('revision')->with('css/custom.css')->willReturn('12:7');

		$store = new CachedRuntimeFileStore(store: $inner, cacheFactory: $this->factory());
		self::assertSame(expected: ':root{}', actual: $store->read(name: 'css/custom.css'));
		self::assertSame(expected: ['css/tokens/a.css'], actual: $store->listDirectory(directory: 'css/tokens'));
		self::assertSame(expected: '12:7', actual: $store->revision(name: 'css/custom.css'));
	}//end testReadsListingsAndRevisionsGoToTheStore()
}//end class
