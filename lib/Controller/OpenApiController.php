<?php

/**
 * Thematiq OpenAPI document controller.
 *
 * Publishes the app's OpenAPI document at `/api/openapi.json`, as the NL API
 * Design Rules require (/core/publish-openapi).
 *
 * @category  Controller
 * @package   OCA\Thematiq\Controller
 * @author    Conduction Development Team <info@conduction.nl>
 * @copyright 2026 Conduction B.V.
 * @license   EUPL-1.2 https://joinup.ec.europa.eu/collection/eupl/eupl-text-eupl-12
 * @link      https://conduction.nl
 *
 * @spec openspec/specs/api-contract/spec.md
 *
 * SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>
 * SPDX-License-Identifier: EUPL-1.2
 */

declare(strict_types=1);

namespace OCA\Thematiq\Controller;

use OCA\Thematiq\Http\EncodedJsonResponse;
use OCA\Thematiq\Kernel\Contracts\AppIdentity;
use OCP\App\IAppManager;
use OCP\AppFramework\Controller;
use OCP\AppFramework\Http;
use OCP\AppFramework\Http\Attribute\AnonRateLimit;
use OCP\AppFramework\Http\Attribute\NoCSRFRequired;
use OCP\AppFramework\Http\Attribute\PublicPage;
use OCP\AppFramework\Http\JSONResponse;
use OCP\AppFramework\Http\Response;
use OCP\ICache;
use OCP\ICacheFactory;
use OCP\IRequest;
use stdClass;

/**
 * GET /api/openapi.json.
 *
 * @category Controller
 * @package  OCA\Thematiq\Controller
 * @author   Conduction Development Team <info@conduction.nl>
 * @license  EUPL-1.2 https://joinup.ec.europa.eu/collection/eupl/eupl-text-eupl-12
 * @link     https://conduction.nl
 *
 * @spec openspec/specs/api-contract/spec.md
 */
class OpenApiController extends Controller {

	/**
	 * Local cache for the encoded document, so a read does not decode and
	 * re-encode the whole file every time.
	 *
	 * @var ICache
	 */
	private readonly ICache $cache;

	/**
	 * Constructor.
	 *
	 * @param IRequest $request The request.
	 * @param IAppManager $appManager Resolves the app path and the installed version.
	 * @param ICacheFactory $cacheFactory Gives the local cache the encoded document is kept in.
	 *
	 * @psalm-suppress PossiblyUnusedMethod Instantiated via Nextcloud dependency injection.
	 */
	public function __construct(
		IRequest $request,
		private readonly IAppManager $appManager,
		ICacheFactory $cacheFactory,
	) {
		parent::__construct(appName: AppIdentity::APP_ID, request: $request);
		$this->cache = $cacheFactory->createLocal(prefix: 'thematiq_openapi');
	}//end __construct()

	/**
	 * The OpenAPI document of this app, readable from any origin.
	 *
	 * The document describes the API, not its data, so it is public. Its
	 * `info.version` is the installed app version, which is also what every
	 * API response carries in `API-Version`.
	 *
	 * @return Response The document as JSON, or a 404 JSON error when it is not installed.
	 *
	 * @PublicPage
	 * @NoCSRFRequired
	 *
	 * @spec openspec/specs/api-contract/spec.md
	 */
	#[PublicPage]
	#[NoCSRFRequired]
	#[AnonRateLimit(limit: 120, period: 60)]
	public function show(): Response {
		$body = $this->encodedDocument();
		$response = new JSONResponse(
			data: ['error' => 'The OpenAPI document is not installed'],
			statusCode: Http::STATUS_NOT_FOUND
		);
		if ($body !== null) {
			$response = new EncodedJsonResponse(body: $body);
		}

		$response->addHeader(name: 'Access-Control-Allow-Origin', value: '*');

		return $response;
	}//end show()

	/**
	 * The installed document as the JSON body to serve, with the installed version.
	 *
	 * The body is kept in the local cache under the app version and the
	 * file's size and modification time, so a changed file or an upgrade
	 * is served at once and an unchanged one is not decoded again.
	 *
	 * @return string|null The body, or null when the document is missing or not a document.
	 *
	 * @spec openspec/specs/api-contract/spec.md
	 */
	private function encodedDocument(): ?string {
		$path = $this->appManager->getAppPath(appId: AppIdentity::APP_ID) . '/openapi.json';
		if (is_readable($path) === false) {
			return null;
		}

		return $this->cachedOrFresh(path: $path, version: $this->appManager->getAppVersion(appId: AppIdentity::APP_ID));
	}//end encodedDocument()

	/**
	 * The cached body for this file and version, or a fresh one that is then cached.
	 *
	 * @param string $path The openapi.json path.
	 * @param string $version The installed app version.
	 *
	 * @return string|null The body, or null when the file does not parse.
	 */
	private function cachedOrFresh(string $path, string $version): ?string {
		$key = self::cacheKey(path: $path, version: $version);
		$cached = $this->cache->get(key: $key);
		if (is_string($cached) === true) {
			return $cached;
		}

		$body = $this->freshBody(path: $path, version: $version);
		if ($body !== null) {
			$this->cache->set(key: $key, value: $body, ttl: 3600);
		}

		return $body;
	}//end cachedOrFresh()

	/**
	 * The cache key: the app version and the file's time, size and path, so any change reads it again.
	 *
	 * @param string $path The openapi.json path.
	 * @param string $version The installed app version.
	 *
	 * @return string The key.
	 */
	private static function cacheKey(string $path, string $version): string {
		return hash(algo: 'xxh128', data: $version . '|' . (int)filemtime($path) . '|' . (int)filesize($path) . '|' . $path);
	}//end cacheKey()

	/**
	 * Read and encode the document, stamped with the installed app version.
	 *
	 * @param string $path The openapi.json path.
	 * @param string $version The installed app version.
	 *
	 * @return string|null The body, or null when the file does not parse.
	 */
	private function freshBody(string $path, string $version): ?string {
		$document = $this->document(path: $path);
		if ($document === null) {
			return null;
		}

		$document->info->version = $version;

		// The same flags JSONResponse renders with, so the body is byte-for-byte what it served.
		return (string)json_encode($document, JSON_HEX_TAG);
	}//end freshBody()

	/**
	 * The installed OpenAPI document, decoded with empty JSON objects kept as objects.
	 *
	 * @param string $path The readable document file.
	 *
	 * @return stdClass|null The document, or null when it is not a document.
	 *
	 * @spec openspec/specs/api-contract/spec.md
	 */
	private function document(string $path): ?stdClass {
		$document = json_decode((string)file_get_contents($path), false);
		if ($document instanceof stdClass && ($document->info ?? null) instanceof stdClass) {
			return $document;
		}

		return null;
	}//end document()
}//end class
