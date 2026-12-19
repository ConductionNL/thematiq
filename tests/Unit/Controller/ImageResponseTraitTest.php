<?php

/**
 * Unit tests for the image response trait the image controllers share.
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V.
 */

declare(strict_types=1);

namespace OCA\Thematiq\Tests\Unit\Controller;

use OCA\Thematiq\Controller\ImageResponseTrait;
use OCP\AppFramework\Http;
use OCP\AppFramework\Http\DataDisplayResponse;
use PHPUnit\Framework\TestCase;

/**
 * A missing image is a 404; a present one is served locked down.
 */
class ImageResponseTraitTest extends TestCase {

	/**
	 * Call the private trait method through a throwaway host class.
	 *
	 * @param array|null $image        The image row or null.
	 * @param string     $cacheControl The Cache-Control value.
	 *
	 * @return \OCP\AppFramework\Http\Response
	 */
	private function respond(?array $image, string $cacheControl): \OCP\AppFramework\Http\Response {
		$host = new class () {
			use ImageResponseTrait;

			/**
			 * Expose the private method.
			 *
			 * @param array|null $image        Image row.
			 * @param string     $cacheControl Cache header.
			 *
			 * @return \OCP\AppFramework\Http\Response
			 */
			public function call(?array $image, string $cacheControl): \OCP\AppFramework\Http\Response {
				return $this->imageResponse($image, $cacheControl);
			}
		};
		return $host->call($image, $cacheControl);
	}//end respond()

	/**
	 * No image answers 404 with no body.
	 *
	 * @return void
	 */
	public function testMissingImageIsNotFound(): void {
		$response = $this->respond(null, 'no-cache');
		self::assertSame(Http::STATUS_NOT_FOUND, $response->getStatus());
		self::assertNotInstanceOf(DataDisplayResponse::class, $response);
	}//end testMissingImageIsNotFound()

	/**
	 * An image is served with its mime and a sandboxing header set.
	 *
	 * @return void
	 */
	public function testImageIsServedWithHardeningHeaders(): void {
		$response = $this->respond(['bytes' => '<svg/>', 'mime' => 'image/svg+xml'], 'max-age=60');
		self::assertInstanceOf(DataDisplayResponse::class, $response);
		self::assertSame(Http::STATUS_OK, $response->getStatus());
		self::assertSame('<svg/>', $response->render());
		// getHeaders() needs a booted server; read the raw header bag the trait filled.
		$headers = (new \ReflectionProperty(\OCP\AppFramework\Http\Response::class, 'headers'))->getValue($response);
		self::assertSame('image/svg+xml', $headers['Content-Type']);
		self::assertSame('nosniff', $headers['X-Content-Type-Options']);
		self::assertSame("default-src 'none'; style-src 'unsafe-inline'; img-src data:", $headers['Content-Security-Policy']);
		self::assertSame('max-age=60', $headers['Cache-Control']);
	}//end testImageIsServedWithHardeningHeaders()
}//end class
