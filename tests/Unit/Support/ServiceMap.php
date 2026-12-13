<?php

/**
 * A container that answers a fixed map of services, for services that resolve their collaborators lazily.
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V.
 */

declare(strict_types=1);

namespace OCA\Thematiq\Tests\Unit\Support;

use Psr\Container\ContainerInterface;
use RuntimeException;

/**
 * Answers the services it was given by id and records which ids were asked for.
 */
final class ServiceMap implements ContainerInterface {

	/**
	 * The ids asked for, in order.
	 *
	 * @var array<int, string>
	 */
	public array $asked = [];

	/**
	 * Constructor.
	 *
	 * @param array<string, object> $services The services by id.
	 */
	public function __construct(
		private readonly array $services,
	) {
	}//end __construct()

	/**
	 * The service for an id.
	 *
	 * @param string $id The id.
	 *
	 * @return object The service.
	 *
	 * @throws RuntimeException When the id is not in the map.
	 */
	public function get(string $id): object {
		$this->asked[] = $id;
		if (isset($this->services[$id]) === false) {
			throw new RuntimeException('ServiceMap: no service for ' . $id);
		}

		return $this->services[$id];
	}//end get()

	/**
	 * Whether the map holds an id.
	 *
	 * @param string $id The id.
	 *
	 * @return bool True when it does.
	 */
	public function has(string $id): bool {
		return isset($this->services[$id]);
	}//end has()
}//end class
