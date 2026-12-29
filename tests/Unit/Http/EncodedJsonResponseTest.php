<?php

/**
 * Unit tests for EncodedJsonResponse: a pre-encoded JSON body served with JSONResponse's headers.
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V.
 *
 * @category Test
 * @package  OCA\Thematiq\Tests\Unit\Http
 *
 * @author    Conduction Development Team <dev@conduction.nl>
 * @copyright 2026 Conduction B.V.
 * @license   EUPL-1.2 https://joinup.ec.europa.eu/collection/eupl/eupl-text-eupl-12
 *
 * @link https://conduction.nl
 *
 * @spec openspec/specs/api-contract/spec.md
 */

declare(strict_types=1);

namespace OCA\Thematiq\Tests\Unit\Http;

use OCA\Thematiq\Http\EncodedJsonResponse;
use OCP\AppFramework\Http;
use OCP\AppFramework\Http\Response;
use PHPUnit\Framework\TestCase;

/**
 * Tests that the body is served as given, with the JSON content type and the chosen status.
 */
class EncodedJsonResponseTest extends TestCase {
	/**
	 * The body renders verbatim, status defaults to 200 and the content type is JSON.
	 *
	 * @return void
	 */
	public function testRendersBodyVerbatimWithDefaults(): void {
		$response = new EncodedJsonResponse(body: '{"a":1}');

		$this->assertSame('{"a":1}', $response->render());
		$this->assertSame(Http::STATUS_OK, $response->getStatus());
		// getHeaders() needs a Nextcloud server, so read the response's own headers.
		$headers = (new \ReflectionProperty(Response::class, 'headers'))->getValue($response);
		$this->assertSame('application/json; charset=utf-8', $headers['Content-Type']);
	}//end testRendersBodyVerbatimWithDefaults()

	/**
	 * An explicit status code is kept.
	 *
	 * @return void
	 */
	public function testKeepsGivenStatus(): void {
		$response = new EncodedJsonResponse(body: '[]', statusCode: Http::STATUS_NOT_FOUND);

		$this->assertSame(Http::STATUS_NOT_FOUND, $response->getStatus());
		$this->assertSame('[]', $response->render());
	}//end testKeepsGivenStatus()
}//end class
