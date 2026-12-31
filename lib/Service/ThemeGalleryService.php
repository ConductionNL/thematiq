<?php

/**
 * Thematiq Theme Gallery Service.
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
 * @spec openspec/specs/theme-gallery/spec.md
 */

declare(strict_types=1);

namespace OCA\Thematiq\Service;

use OCA\Thematiq\Kernel\Contracts\AppIdentity;
use OCA\Thematiq\Kernel\Contracts\ThemeGalleryServiceInterface;
use OCP\Http\Client\IResponse;
use OCP\IConfig;
use Throwable;

/**
 * Reads the theme gallery index: an opt-in, bounded request to one configurable URL.
 *
 * Off by default. While off, nothing is requested. When on, the index is read when an
 * administrator opens the Gallery block, at most once an hour, and revalidated with its
 * ETag after that. Requests carry no cookies or instance data and time out after 10 s.
 * Entries GalleryEntryValidator refuses are not listed.
 *
 * @spec openspec/specs/theme-gallery/spec.md
 */
class ThemeGalleryService implements ThemeGalleryServiceInterface {

	/**
	 * App config key: 'yes' when the gallery is on.
	 *
	 * @var string
	 */
	public const CONFIG_ENABLED = 'gallery_enabled';

	/**
	 * App config key: the index URL, for a mirror.
	 *
	 * @var string
	 */
	public const CONFIG_INDEX_URL = 'gallery_index_url';

	/**
	 * App config key: the cached index, `{fetchedAt, etag, entries}`. Lazy, so
	 * it is not loaded on every request for every user.
	 *
	 * @var string
	 */
	private const CONFIG_CACHE = 'gallery_index_cache';

	/**
	 * The largest index that is read, in bytes. The index lists entries, not
	 * token sets; a few hundred entries fit well inside this.
	 *
	 * @var integer
	 */
	public const MAX_INDEX_BYTES = (1024 * 1024);

	/**
	 * The index this repository publishes.
	 *
	 * @var string
	 */
	public const DEFAULT_INDEX_URL = 'https://raw.githubusercontent.com/ConductionNL/thematiq/development/gallery/index.json';

	/**
	 * How long a read index is used without asking again.
	 *
	 * @var integer
	 */
	private const CACHE_SECONDS = 3600;

	/**
	 * Request timeout in seconds.
	 *
	 * @var integer
	 */
	public const TIMEOUT_SECONDS = 10;

	/**
	 * Constructor.
	 *
	 * @param IConfig $config App config.
	 * @param GalleryIndexFetch $fetching The HTTP client service, the entry validator and the logger.
	 * @param CustomTokenSetService $customSets The installed custom sets, for provenance.
	 * @param GalleryIndexCache $cache The app config and the clock.
	 */
	public function __construct(
		private IConfig $config,
		private readonly GalleryIndexFetch $fetching,
		private CustomTokenSetService $customSets,
		private readonly GalleryIndexCache $cache,
	) {
	}//end __construct()

	/**
	 * Whether the gallery is on.
	 *
	 * @return boolean True when an administrator turned it on.
	 *
	 * @spec openspec/specs/theme-gallery/spec.md#requirement-the-gallery-is-opt-in-and-disclosed
	 */
	public function isEnabled(): bool {
		return (new AppConfigToggle(config: $this->config, key: self::CONFIG_ENABLED))->isOn();
	}//end isEnabled()

	/**
	 * Turn the gallery on or off.
	 *
	 * @param boolean $enabled The new state.
	 *
	 * @return void
	 *
	 * @spec openspec/specs/theme-gallery/spec.md#requirement-the-gallery-is-opt-in-and-disclosed
	 */
	public function setEnabled(bool $enabled): void {
		(new AppConfigToggle(config: $this->config, key: self::CONFIG_ENABLED))->set(enabled: $enabled);
	}//end setEnabled()

	/**
	 * The index URL: the configured mirror, or the default.
	 *
	 * @return string The URL.
	 *
	 * @spec openspec/specs/theme-gallery/spec.md#requirement-the-gallery-is-opt-in-and-disclosed
	 */
	public function getIndexUrl(): string {
		$url = trim($this->config->getAppValue(AppIdentity::APP_ID, self::CONFIG_INDEX_URL, ''));
		if ($url === '') {
			return self::DEFAULT_INDEX_URL;
		}

		return $url;
	}//end getIndexUrl()

	/**
	 * What the Gallery block shows. Makes no request while the gallery is off.
	 *
	 * @return array{enabled: bool, host: string, reachable: bool|null, entries: array<int, array<string, mixed>>}
	 *
	 * @spec openspec/specs/theme-gallery/spec.md#requirement-an-administrator-browses-the-gallery
	 * @spec openspec/specs/theme-gallery/spec.md#requirement-updates-are-offered-never-applied
	 */
	public function browse(): array {
		$result = [
			'enabled' => $this->isEnabled(),
			'host' => (string)parse_url($this->getIndexUrl(), PHP_URL_HOST),
			'reachable' => null,
			'entries' => [],
		];
		if ($result['enabled'] === false) {
			return $result;
		}

		return $this->withGallery(result: $result);
	}//end browse()

	/**
	 * The browse result with the fetched entries and whether the index answered.
	 *
	 * @param array<string, mixed> $result The browse result of an enabled gallery.
	 *
	 * @return array<string, mixed> The result with `reachable` and `entries` filled.
	 *
	 * @spec openspec/specs/theme-gallery/spec.md#requirement-an-administrator-browses-the-gallery
	 */
	private function withGallery(array $result): array {
		$entries = $this->entries();
		$result['reachable'] = ($entries !== null);
		foreach (($entries ?? []) as $entry) {
			$result['entries'][] = $this->withInstalled(entry: $entry);
		}

		return $result;
	}//end withGallery()

	/**
	 * A gallery entry with the installed set it matches and whether an update is offered.
	 *
	 * @param array<string, mixed> $entry The gallery entry.
	 *
	 * @return array<string, mixed> The entry with `installed` and `updateAvailable`.
	 *
	 * @spec openspec/specs/theme-gallery/spec.md#requirement-updates-are-offered-never-applied
	 */
	private function withInstalled(array $entry): array {
		$installed = $this->installedFor(galleryId: $entry['id']);
		$entry['installed'] = null;
		$entry['updateAvailable'] = false;
		if ($installed !== null) {
			$entry['installed'] = (string)$installed['id'];
			$entry['updateAvailable'] = (($installed['provenance']['sha256'] ?? null) !== $entry['sha256']);
		}

		return $entry;
	}//end withInstalled()

	/**
	 * One valid index entry by id, or null when the gallery is off, unreachable or lacks it.
	 *
	 * @param string $galleryId The entry id.
	 *
	 * @return array<string, mixed>|null The entry.
	 *
	 * @spec openspec/specs/theme-gallery/spec.md#requirement-installing-is-checked-and-goes-through-the-upload-path
	 */
	public function findEntry(string $galleryId): ?array {
		if ($this->isEnabled() === false) {
			return null;
		}

		foreach (($this->entries() ?? []) as $entry) {
			if ($entry['id'] === $galleryId) {
				return $entry;
			}
		}

		return null;
	}//end findEntry()

	/**
	 * The installed custom set that came from this gallery entry, if any.
	 *
	 * @param string $galleryId The entry id.
	 *
	 * @return array<string, mixed>|null The custom set as CustomTokenSetService::list() returns it.
	 *
	 * @spec openspec/specs/theme-gallery/spec.md#requirement-updates-are-offered-never-applied
	 */
	public function installedFor(string $galleryId): ?array {
		foreach ($this->customSets->list() as $set) {
			if (($set['provenance']['galleryId'] ?? null) === $galleryId) {
				return $set;
			}
		}

		return null;
	}//end installedFor()

	/**
	 * The valid entries of the index, from the cache or the network; null when unreachable.
	 *
	 * @return array<int, array<string, mixed>>|null The entries.
	 */
	private function entries(): ?array {
		$raw = $this->readIndex();
		if ($raw === null) {
			return null;
		}

		// Validated again: a cache written before only valid entries were
		// kept still holds the raw list.
		return $this->validEntries(raw: $raw);
	}//end entries()

	/**
	 * The entries GalleryEntryValidator accepts, in index order.
	 *
	 * @param array<int, mixed> $raw The raw entries.
	 *
	 * @return array<int, array<string, mixed>> The valid entries.
	 */
	private function validEntries(array $raw): array {
		$entries = [];
		foreach ($raw as $item) {
			$entry = $this->fetching->entries->validate(raw: $item);
			if ($entry !== null) {
				$entries[] = $entry;
			}
		}

		return $entries;
	}//end validEntries()

	/**
	 * The valid entries: cached for an hour, then revalidated with the ETag.
	 *
	 * Only the valid entries are cached, so an index padded with entries the
	 * validator refuses does not end up in app config.
	 *
	 * @return array<int, mixed>|null The entries, or null when the index cannot be read.
	 */
	private function readIndex(): ?array {
		$now = $this->cache->time->getTime();
		$cache = $this->readCache();
		if ($this->isFresh(cache: $cache, now: $now) === true) {
			return $cache['entries'];
		}

		return $this->revalidate(cache: $cache, now: $now);
	}//end readIndex()

	/**
	 * Fetch the index with the cached ETag: keep the cached entries when it is
	 * unchanged, else store and return the fetched ones.
	 *
	 * @param array<string, mixed>|null $cache The cached index, if any.
	 * @param int                       $now   The current time.
	 *
	 * @return array<int, mixed>|null The entries, or null when the index cannot be read.
	 */
	private function revalidate(?array $cache, int $now): ?array {
		$response = $this->fetch(etag: $this->etagOf(cache: $cache));
		if ($response === null) {
			return null;
		}

		if ($this->unchanged(response: $response, cache: $cache) === true) {
			$cache['fetchedAt'] = $now;
			$this->writeCache(cache: $cache);
			return $cache['entries'];
		}

		return $this->storeFetched(response: $response, now: $now);
	}//end revalidate()

	/**
	 * Whether the cached index is still within its lifetime.
	 *
	 * @param array<string, mixed>|null $cache The cache, or null.
	 * @param int                       $now   The current time.
	 *
	 * @return bool True when it can be used without asking the server.
	 */
	private function isFresh(array|null $cache, int $now): bool {
		return $cache !== null && ($now - (int)($cache['fetchedAt'] ?? 0)) < self::CACHE_SECONDS;
	}//end isFresh()

	/**
	 * The ETag of the cached index.
	 *
	 * @param array<string, mixed>|null $cache The cache, or null.
	 *
	 * @return string The ETag; empty without one.
	 */
	private function etagOf(array|null $cache): string {
		return (string)($cache['etag'] ?? '');
	}//end etagOf()

	/**
	 * Whether the server answered that the cached index is unchanged.
	 *
	 * @param array<string, mixed>      $response The fetch answer.
	 * @param array<string, mixed>|null $cache    The cache, or null.
	 *
	 * @return bool True for a 304 with a cache to reuse.
	 */
	private function unchanged(array $response, array|null $cache): bool {
		return $response['status'] === 304 && $cache !== null;
	}//end unchanged()

	/**
	 * Validate a fresh index answer, cache its entries and return them.
	 *
	 * @param array<string, mixed> $response The fetch answer (status, body, etag).
	 * @param int                  $now      The current time.
	 *
	 * @return array<int, mixed>|null The entries, or null when the answer holds no entries list.
	 */
	private function storeFetched(array $response, int $now): ?array {
		$decoded = json_decode($response['body'], true);
		if ($response['status'] !== 200 || is_array($decoded) === false || is_array($decoded['entries'] ?? null) === false) {
			$this->fetching->logger->info('thematiq gallery: the index answered {status} without an entries list', ['status' => $response['status']]);
			return null;
		}

		$cache = [
			'url' => $this->getIndexUrl(),
			'fetchedAt' => $now,
			'etag' => $response['etag'],
			'entries' => $this->validEntries(raw: array_values($decoded['entries'])),
		];
		$this->writeCache(cache: $cache);

		return $cache['entries'];
	}//end storeFetched()

	/**
	 * The cached index for the current URL, or null.
	 *
	 * @return array{url: string, fetchedAt: int, etag: string, entries: array<int, mixed>}|null The cache.
	 */
	private function readCache(): ?array {
		$cache = json_decode($this->cache->appConfig->getValueString(AppIdentity::APP_ID, self::CONFIG_CACHE, '', lazy: true), true);
		if (is_array($cache) === false || ($cache['url'] ?? null) !== $this->getIndexUrl() || is_array($cache['entries'] ?? null) === false) {
			return null;
		}

		return $cache;
	}//end readCache()

	/**
	 * Store the cache.
	 *
	 * @param array<string, mixed> $cache The cache.
	 *
	 * @return void
	 */
	private function writeCache(array $cache): void {
		$this->cache->appConfig->setValueString(AppIdentity::APP_ID, self::CONFIG_CACHE, (string)json_encode($cache, JSON_UNESCAPED_SLASHES), lazy: true);
	}//end writeCache()

	/**
	 * One bounded GET of the index.
	 *
	 * @param string $etag The ETag to revalidate, or ''.
	 *
	 * @return array{status: int, body: string, etag: string}|null The answer, or null when the host did not answer
	 *                                                             or sent an index larger than MAX_INDEX_BYTES.
	 */
	private function fetch(string $etag): ?array {
		try {
			$response = $this->fetching->clientService->newClient()->get(
				$this->getIndexUrl(),
				['timeout' => self::TIMEOUT_SECONDS, 'headers' => $this->requestHeaders(etag: $etag)]
			);
		} catch (Throwable $e) {
			$this->fetching->logger->info('thematiq gallery: the index could not be read: {message}', ['message' => $e->getMessage()]);
			return null;
		}

		return $this->answer(response: $response);
	}//end fetch()

	/**
	 * The index answer, unless the body is larger than the bound.
	 *
	 * @param IResponse $response The response of the index request.
	 *
	 * @return array{status: int, body: string, etag: string}|null The answer, or null when the index is too large.
	 */
	private function answer(IResponse $response): ?array {
		$body = (string)$response->getBody();
		if (strlen($body) > self::MAX_INDEX_BYTES) {
			$this->fetching->logger->info('thematiq gallery: the index is larger than {max} bytes and was not read', ['max' => self::MAX_INDEX_BYTES]);
			return null;
		}

		return [
			'status' => $response->getStatusCode(),
			'body' => $body,
			'etag' => $response->getHeader('ETag'),
		];
	}//end answer()

	/**
	 * The index request's headers: JSON, conditional on the stored ETag when there is one.
	 *
	 * @param string $etag The ETag of the stored index, or ''.
	 *
	 * @return array<string, string> The headers.
	 */
	private function requestHeaders(string $etag): array {
		if ($etag === '') {
			return ['Accept' => 'application/json'];
		}

		return ['Accept' => 'application/json', 'If-None-Match' => $etag];
	}//end requestHeaders()
}//end class
