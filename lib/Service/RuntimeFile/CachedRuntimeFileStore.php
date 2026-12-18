<?php

/**
 * Runtime files with their existence answered from the distributed cache.
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V.
 *
 * @category  Service
 * @package   OCA\Thematiq
 * @author    Conduction <info@conduction.nl>
 * @copyright 2026 Conduction B.V.
 * @license   EUPL-1.2 https://joinup.ec.europa.eu/collection/eupl/eupl-text-eupl-12
 * @link      https://github.com/ConductionNL/thematiq
 *
 * @spec openspec/specs/runtime-file-storage/spec.md
 */

declare(strict_types=1);

namespace OCA\Thematiq\Service\RuntimeFile;

use OCP\ICache;
use OCP\ICacheFactory;
use Throwable;

/**
 * {@see RuntimeFileStore} in front of {@see AppDataRuntimeFileStore} that keeps
 * the answer to `exists()` in Nextcloud's distributed cache.
 *
 * The theme listener asks the store, on every Nextcloud page render, whether it
 * holds a runtime copy of a few stylesheets; each answer is an app data folder
 * lookup in the file cache (~0.5 ms). The answers are kept under a generation
 * that every `write()` and `delete()` through this store replaces, so a change
 * shows on the next request on every server that shares the cache. Without a
 * cache the store lists a directory once per request and the existence
 * questions about it are answered from that listing; a write or delete through
 * this store drops it. Reads, listings and revisions always go to the store.
 *
 * @spec openspec/specs/runtime-file-storage/spec.md
 */
final class CachedRuntimeFileStore implements RuntimeFileStore {

	/**
	 * The cache prefix.
	 *
	 * @var string
	 */
	public const CACHE_PREFIX = 'thematiq-runtime-files';

	/**
	 * The key of the current generation.
	 *
	 * @var string
	 */
	private const GENERATION_KEY = 'generation';

	/**
	 * How long an answer is kept, in seconds; the generation replaces it sooner on a change.
	 *
	 * @var int
	 */
	private const TTL = 3600;

	/**
	 * The cache, or null when the instance has none.
	 *
	 * @var ICache|null
	 */
	private ?ICache $cache = null;

	/**
	 * The generation read for this request.
	 *
	 * @var string|null
	 */
	private ?string $generation = null;

	/**
	 * Without a cache: the names each directory held when it was first asked
	 * about in this request, as keys. Emptied by a write or delete.
	 *
	 * @var array<string, array<string, true>>
	 */
	private array $listings = [];

	/**
	 * The name policy, for the same refusal the store gives.
	 *
	 * @var RuntimeFileNames
	 */
	private readonly RuntimeFileNames $names;

	/**
	 * Constructor.
	 *
	 * @param AppDataRuntimeFileStore $store The store that holds the files.
	 * @param ICacheFactory $cacheFactory Creates the distributed cache.
	 *
	 * @spec openspec/specs/runtime-file-storage/spec.md
	 */
	public function __construct(
		private readonly AppDataRuntimeFileStore $store,
		ICacheFactory $cacheFactory,
	) {
		$this->names = new RuntimeFileNames();
		try {
			if ($cacheFactory->isAvailable() === true) {
				$this->cache = $cacheFactory->createDistributed(self::CACHE_PREFIX);
			}
		} catch (Throwable $e) {
			$this->cache = null;
		}
	}//end __construct()

	/**
	 * Read a file.
	 *
	 * @param string $name An allowed name.
	 *
	 * @return string|null The content, or null when the store holds no such file.
	 *
	 * @spec openspec/specs/runtime-file-storage/spec.md
	 */
	public function read(string $name): ?string {
		return $this->store->read(name: $name);
	}//end read()

	/**
	 * Write a file, and replace the generation so every server sees it.
	 *
	 * @param string $name An allowed name.
	 * @param string $content The content.
	 *
	 * @return void
	 *
	 * @spec openspec/specs/runtime-file-storage/spec.md
	 */
	public function write(string $name, string $content): void {
		try {
			$this->store->write(name: $name, content: $content);
		} finally {
			$this->listings = [];
			$this->renewGeneration();
		}
	}//end write()

	/**
	 * Whether the store holds a file, from the cache when it knows.
	 *
	 * @param string $name An allowed name.
	 *
	 * @return bool True when it does.
	 *
	 * @spec openspec/specs/runtime-file-storage/spec.md
	 */
	public function exists(string $name): bool {
		$cache = $this->cache;
		if ($cache === null) {
			return $this->listedInRequest(name: $name);
		}

		$key = 'exists/' . $this->generation() . '/' . sha1($name);
		$known = $cache->get($key);
		if ($known === 1 || $known === 0) {
			return $known === 1;
		}

		$exists = $this->store->exists(name: $name);
		$answer = 0;
		if ($exists === true) {
			$answer = 1;
		}

		$cache->set($key, $answer, self::TTL);

		return $exists;
	}//end exists()

	/**
	 * Without a cache: whether the store holds a file, from one listing of its directory per request.
	 *
	 * A themed page asks about up to fifteen logo names in one directory (the
	 * dark, emblem and watermark variants, each in five extensions), and the
	 * store answers each with its own file cache lookup. One listing answers
	 * them all. The listing holds the same allowed names the store would find.
	 *
	 * @param string $name An allowed name.
	 *
	 * @return bool True when it does.
	 */
	private function listedInRequest(string $name): bool {
		$this->names->assertAllowed(name: $name);
		[$directory] = $this->names->split(name: $name);
		if (isset($this->listings[$directory]) === false) {
			$this->listings[$directory] = array_fill_keys($this->store->listDirectory(directory: $directory), true);
		}

		return isset($this->listings[$directory][$name]);
	}//end listedInRequest()

	/**
	 * Delete a file, and replace the generation so every server sees it.
	 *
	 * @param string $name An allowed name.
	 *
	 * @return void
	 *
	 * @spec openspec/specs/runtime-file-storage/spec.md
	 */
	public function delete(string $name): void {
		try {
			$this->store->delete(name: $name);
		} finally {
			$this->listings = [];
			$this->renewGeneration();
		}
	}//end delete()

	/**
	 * The names in one directory.
	 *
	 * @param string $directory An app-relative directory.
	 *
	 * @return array<int, string> Full names, such as `css/tokens/example.css`.
	 *
	 * @spec openspec/specs/runtime-file-storage/spec.md
	 */
	public function listDirectory(string $directory): array {
		return $this->store->listDirectory(directory: $directory);
	}//end listDirectory()

	/**
	 * The revision of a file.
	 *
	 * @param string $name An allowed name.
	 *
	 * @return string The revision, or an empty string when the file is absent.
	 *
	 * @spec openspec/specs/runtime-file-storage/spec.md
	 */
	public function revision(string $name): string {
		return $this->store->revision(name: $name);
	}//end revision()

	/**
	 * The current generation, read once per request; a missing one is started.
	 *
	 * @return string The generation.
	 */
	private function generation(): string {
		if ($this->generation !== null) {
			return $this->generation;
		}

		$stored = $this->cache?->get(self::GENERATION_KEY);
		if (is_string($stored) === true && $stored !== '') {
			$this->generation = $stored;
			return $stored;
		}

		return $this->renewGeneration();
	}//end generation()

	/**
	 * Start a new generation, so every answer kept so far is no longer read.
	 *
	 * @return string The new generation.
	 */
	private function renewGeneration(): string {
		$this->generation = bin2hex(random_bytes(8));
		$this->cache?->set(self::GENERATION_KEY, $this->generation);

		return $this->generation;
	}//end renewGeneration()
}//end class
