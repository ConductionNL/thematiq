<?php

/**
 * Thematiq image response trait.
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V.
 *
 * @category  Controller
 * @package   OCA\Thematiq
 * @author    Conduction <info@conduction.nl>
 * @copyright 2026 Conduction B.V.
 * @license   EUPL-1.2 https://joinup.ec.europa.eu/collection/eupl/eupl-text-eupl-12
 * @link      https://github.com/ConductionNL/thematiq
 *
 * @spec exclude Response plumbing shared by the controllers that serve a stored image.
 */

declare(strict_types=1);

namespace OCA\Thematiq\Controller;

use OCP\AppFramework\Http;
use OCP\AppFramework\Http\DataDisplayResponse;
use OCP\AppFramework\Http\Response;

/**
 * Serves a stored image with the headers that keep an uploaded SVG inert.
 */
trait ImageResponseTrait {

	/**
	 * The image as a response, or 404 when there is none.
	 *
	 * @param array{bytes: string, mime: string}|null $image The image bytes and media type.
	 * @param string $cacheControl The `Cache-Control` value.
	 *
	 * @return Response The image, or 404.
	 */
	private function imageResponse(array|null $image, string $cacheControl): Response {
		if ($image === null) {
			return new Response(Http::STATUS_NOT_FOUND);
		}

		$response = new DataDisplayResponse($image['bytes'], Http::STATUS_OK, ['Content-Type' => $image['mime']]);
		$response->addHeader('X-Content-Type-Options', 'nosniff');
		$response->addHeader('Content-Security-Policy', "default-src 'none'; style-src 'unsafe-inline'; img-src data:");
		$response->addHeader('Cache-Control', $cacheControl);

		return $response;
	}//end imageResponse()
}//end trait
