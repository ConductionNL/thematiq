<?php

/**
 * Unit tests for RuntimeFileController, which serves files from the runtime store.
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V.
 */

declare(strict_types=1);

namespace OCA\Thematiq\Tests\Unit\Controller;

use OCA\Thematiq\Controller\RuntimeFileController;
use OCA\Thematiq\Service\RuntimeFile\RuntimeFileLocator;
use OCA\Thematiq\Service\RuntimeFile\RuntimeFileStore;
use OCP\AppFramework\Http;
use OCP\AppFramework\Http\DataDisplayResponse;
use OCP\AppFramework\Http\Response;
use OCP\IRequest;
use PHPUnit\Framework\TestCase;
use ReflectionProperty;

/**
 * A stored file is served immutable with its own type; anything else is a 404.
 */
class RuntimeFileControllerTest extends TestCase {

	/**
	 * A controller over a locator whose store answers the given content and revision.
	 *
	 * @param bool        $inStore  What the locator answers for inStore().
	 * @param string|null $content  What the store answers for read().
	 * @param string      $revision What the store answers for revision().
	 *
	 * @return RuntimeFileController
	 */
	private function controller(bool $inStore, ?string $content, string $revision = 'rev-1'): RuntimeFileController {
		$store = $this->createStub(type: RuntimeFileStore::class);
		$store->method(constraint: 'read')->willReturn($content);
		$store->method(constraint: 'revision')->willReturn($revision);

		$files = $this->createStub(type: RuntimeFileLocator::class);
		$files->method(constraint: 'inStore')->willReturn($inStore);
		$files->method(constraint: 'store')->willReturn($store);
		$files->method(constraint: 'contentType')->willReturn('text/css');

		return new RuntimeFileController(appName: 'thematiq', request: $this->createStub(type: IRequest::class), files: $files);
	}//end controller()

	/**
	 * A file in the store is served with its content type, a year-long immutable cache and its revision as ETag.
	 *
	 * @return void
	 */
	public function testAStoredFileIsServedImmutable(): void {
		$response = $this->controller(inStore: true, content: 'body{}', revision: 'abc123')->serve(name: 'tokens/a.css');

		$this->assertInstanceOf(expected: DataDisplayResponse::class, actual: $response);
		$this->assertSame(expected: Http::STATUS_OK, actual: $response->getStatus());
		$this->assertSame(expected: 'body{}', actual: $response->getData());
		$headers = (new ReflectionProperty(Response::class, 'headers'))->getValue($response);
		$this->assertSame(expected: 'text/css', actual: $headers['Content-Type']);
		$this->assertSame(expected: 'public, max-age=31536000, immutable', actual: $headers['Cache-Control']);
		$this->assertSame(expected: 'nosniff', actual: $headers['X-Content-Type-Options']);
		$this->assertSame(expected: 'abc123', actual: $response->getETag());
	}//end testAStoredFileIsServedImmutable()

	/**
	 * A name that is not in the store is a 404 and nothing is read.
	 *
	 * @return void
	 */
	public function testANameOutsideTheStoreIsNotFound(): void {
		$response = $this->controller(inStore: false, content: 'secret')->serve(name: '../config.php');

		$this->assertNotInstanceOf(expected: DataDisplayResponse::class, actual: $response);
		$this->assertSame(expected: Http::STATUS_NOT_FOUND, actual: $response->getStatus());
	}//end testANameOutsideTheStoreIsNotFound()

	/**
	 * A file the store lists but cannot read is a 404, not an empty 200.
	 *
	 * @return void
	 */
	public function testAnUnreadableFileIsNotFound(): void {
		$response = $this->controller(inStore: true, content: null)->serve(name: 'tokens/gone.css');

		$this->assertSame(expected: Http::STATUS_NOT_FOUND, actual: $response->getStatus());
	}//end testAnUnreadableFileIsNotFound()
}//end class
