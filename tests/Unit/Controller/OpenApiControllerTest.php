<?php

/**
 * Unit tests for the OpenAPI document controller.
 *
 * @category Test
 * @package  OCA\Thematiq\Tests\Unit\Controller
 * @author   Conduction Development Team <info@conduction.nl>
 * @license  EUPL-1.2 https://joinup.ec.europa.eu/collection/eupl/eupl-text-eupl-12
 * @link     https://conduction.nl
 *
 * SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>
 * SPDX-License-Identifier: EUPL-1.2
 */

declare(strict_types=1);

namespace OCA\Thematiq\Tests\Unit\Controller;

use OCA\Thematiq\Controller\OpenApiController;
use OCA\Thematiq\Http\EncodedJsonResponse;
use OCP\App\IAppManager;
use OCP\AppFramework\Http\Response;
use OCP\ICache;
use OCP\ICacheFactory;
use OCP\IRequest;
use PHPUnit\Framework\Attributes\CoversClass;
use PHPUnit\Framework\Attributes\UsesClass;
use PHPUnit\Framework\TestCase;
use ReflectionProperty;

/**
 * Pins what GET /api/openapi.json serves.
 */
#[CoversClass(\OCA\Thematiq\Controller\OpenApiController::class)]
#[UsesClass(\OCA\Thematiq\Http\EncodedJsonResponse::class)]
class OpenApiControllerTest extends TestCase {

	/**
	 * What the local cache double holds, shared by every controller a test builds.
	 *
	 * @var array<string,mixed>
	 */
	private array $cached = [];

	/**
	 * Build the controller over an app directory.
	 *
	 * @param string $appPath The app directory.
	 * @param string $version The installed app version.
	 *
	 * @return OpenApiController The controller.
	 */
	private function controller(string $appPath, string $version = '9.8.7'): OpenApiController {
		$appManager = $this->createMock(type: IAppManager::class);
		$appManager->method('getAppPath')->willReturn($appPath);
		$appManager->method('getAppVersion')->willReturn($version);

		$cache = $this->createMock(type: ICache::class);
		$cache->method('get')->willReturnCallback(fn (string $key): mixed => $this->cached[$key] ?? null);
		$cache->method('set')->willReturnCallback(
			function (string $key, mixed $value): bool {
				$this->cached[$key] = $value;
				return true;
			}
		);
		$cacheFactory = $this->createMock(type: ICacheFactory::class);
		$cacheFactory->method('createLocal')->willReturn($cache);

		return new OpenApiController(
			request: $this->createMock(type: IRequest::class),
			appManager: $appManager,
			cacheFactory: $cacheFactory
		);
	}//end controller()

	/**
	 * The JSON body a response serves.
	 *
	 * @param Response $response The response.
	 *
	 * @return string The body.
	 */
	private function body(Response $response): string {
		if ($response instanceof EncodedJsonResponse) {
			return $response->render();
		}

		return (string)json_encode($response->getData());
	}//end body()

	/**
	 * The shipped document is served with the installed version, readable from any origin.
	 *
	 * @spec openspec/specs/api-contract/spec.md#scenario-anyone-can-read-the-api-description
	 *
	 * @return void
	 */
	public function testServesTheShippedDocument(): void {
		$response = $this->controller(appPath: dirname(__DIR__, 3))->show();
		$document = json_decode($this->body(response: $response), true);

		$this->assertSame(expected: 200, actual: $response->getStatus());
		$this->assertSame(expected: '*', actual: $this->headersOf(response: $response)['Access-Control-Allow-Origin']);
		$this->assertSame(expected: '9.8.7', actual: $document['info']['version']);
		$this->assertArrayHasKey(key: '/openapi.json', array: $document['paths']);
	}//end testServesTheShippedDocument()

	/**
	 * Empty JSON objects in the document stay objects when served.
	 *
	 * @return void
	 */
	public function testEmptyObjectsStayObjects(): void {
		$dir = sys_get_temp_dir() . '/openapi-' . uniqid();
		mkdir($dir);
		file_put_contents($dir . '/openapi.json', '{"openapi":"3.0.3","info":{"version":"0"},"paths":{"/x":{"get":{"security":[{}]}}}}');

		$response = $this->controller(appPath: $dir)->show();
		unlink($dir . '/openapi.json');
		rmdir($dir);

		$this->assertStringContainsString(needle: '"security":[{}]', haystack: $this->body(response: $response));
	}//end testEmptyObjectsStayObjects()

	/**
	 * A second read serves the kept body; an upgrade or a changed file is served at once.
	 *
	 * @return void
	 */
	public function testKeptBodyFollowsVersionAndFile(): void {
		$dir = sys_get_temp_dir() . '/openapi-' . uniqid();
		mkdir($dir);
		file_put_contents($dir . '/openapi.json', '{"openapi":"3.0.3","info":{"version":"0","title":"a"},"paths":{}}');

		$first = $this->body(response: $this->controller(appPath: $dir)->show());
		$keys = array_keys($this->cached);
		$second = $this->body(response: $this->controller(appPath: $dir)->show());
		$keptTo = array_keys($this->cached);
		$newer = json_decode($this->body(response: $this->controller(appPath: $dir, version: '9.9.0')->show()), true);

		file_put_contents($dir . '/openapi.json', '{"openapi":"3.0.3","info":{"version":"0","title":"a much longer title"},"paths":{}}');
		clearstatcache();
		$changed = json_decode($this->body(response: $this->controller(appPath: $dir)->show()), true);
		unlink($dir . '/openapi.json');
		rmdir($dir);

		$this->assertCount(expectedCount: 1, haystack: $keys);
		$this->assertSame(expected: $first, actual: $second);
		$this->assertSame(expected: $keys, actual: $keptTo);
		$this->assertSame(expected: '9.9.0', actual: $newer['info']['version']);
		$this->assertSame(expected: 'a much longer title', actual: $changed['info']['title']);
		$this->assertSame(expected: '9.8.7', actual: $changed['info']['version']);
	}//end testKeptBodyFollowsVersionAndFile()

	/**
	 * The served body is what JSONResponse rendered before: JSON content type, tags escaped.
	 *
	 * @return void
	 */
	public function testServedAsJson(): void {
		$dir = sys_get_temp_dir() . '/openapi-' . uniqid();
		mkdir($dir);
		file_put_contents($dir . '/openapi.json', '{"openapi":"3.0.3","info":{"version":"0","description":"<b>x</b>"},"paths":{}}');

		$response = $this->controller(appPath: $dir)->show();
		unlink($dir . '/openapi.json');
		rmdir($dir);

		$this->assertSame(expected: 'application/json; charset=utf-8', actual: $this->headersOf(response: $response)['Content-Type']);
		$this->assertArrayNotHasKey(key: 'Content-Disposition', array: $this->headersOf(response: $response));
		$this->assertStringContainsString(needle: '\u003Cb\u003Ex', haystack: $this->body(response: $response));
	}//end testServedAsJson()

	/**
	 * Without a document the endpoint answers 404 rather than an empty document.
	 *
	 * @return void
	 */
	public function testMissingDocumentIsNotFound(): void {
		$response = $this->controller(appPath: sys_get_temp_dir() . '/no-such-app-' . uniqid())->show();

		$this->assertSame(expected: 404, actual: $response->getStatus());
		$this->assertSame(expected: '*', actual: $this->headersOf(response: $response)['Access-Control-Allow-Origin']);
	}//end testMissingDocumentIsNotFound()

	/**
	 * A file that is not a document with an info object answers 404.
	 *
	 * @return void
	 */
	public function testAFileThatIsNotADocumentIsNotFound(): void {
		$dir = sys_get_temp_dir() . '/openapi-' . uniqid();
		mkdir($dir);
		$statuses = [];
		foreach (['{"openapi":"3.0.3","info":"x"}', '[1,2]', 'not json'] as $body) {
			file_put_contents($dir . '/openapi.json', $body);
			$response = $this->controller(appPath: $dir)->show();
			$statuses[] = [$response->getStatus(), $response->getData()];
		}

		unlink($dir . '/openapi.json');
		rmdir($dir);

		$notFound = [404, ['error' => 'The OpenAPI document is not installed']];
		$this->assertSame(expected: [$notFound, $notFound, $notFound], actual: $statuses);
	}//end testAFileThatIsNotADocumentIsNotFound()

	/**
	 * The headers a response set, read without the server container that
	 * Response::getHeaders() needs.
	 *
	 * @param Response $response The response.
	 *
	 * @return array<string,string> The headers by name.
	 */
	private function headersOf(Response $response): array {
		$property = new ReflectionProperty(Response::class, 'headers');

		return $property->getValue($response);
	}//end headersOf()
}//end class
