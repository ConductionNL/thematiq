<?php

/**
 * A JSON response whose body is already encoded.
 *
 * @category  Http
 * @package   OCA\Thematiq\Http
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

namespace OCA\Thematiq\Http;

use OCP\AppFramework\Http;
use OCP\AppFramework\Http\Response;

/**
 * Serves a JSON body that was encoded earlier, with the headers JSONResponse sets.
 *
 * For a large document that does not change between requests, so it is not
 * decoded and encoded again on every read.
 *
 * @category Http
 * @package  OCA\Thematiq\Http
 * @author   Conduction Development Team <info@conduction.nl>
 * @license  EUPL-1.2 https://joinup.ec.europa.eu/collection/eupl/eupl-text-eupl-12
 * @link     https://conduction.nl
 *
 * @spec openspec/specs/api-contract/spec.md
 *
 * @template-extends Response<Http::STATUS_*, array<string, mixed>>
 */
class EncodedJsonResponse extends Response {

	/**
	 * Constructor.
	 *
	 * @param string $body The encoded JSON body.
	 * @param int $statusCode The HTTP status.
	 *
	 * @psalm-param Http::STATUS_* $statusCode
	 */
	public function __construct(
		private readonly string $body,
		int $statusCode = Http::STATUS_OK,
	) {
		parent::__construct(status: $statusCode);
		$this->addHeader(name: 'Content-Type', value: 'application/json; charset=utf-8');
	}//end __construct()

	/**
	 * The encoded body.
	 *
	 * @return string The body.
	 *
	 * @spec openspec/specs/api-contract/spec.md
	 */
	public function render(): string {
		return $this->body;
	}//end render()
}//end class
