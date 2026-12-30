<?php

/**
 * Custom token set manifest reader.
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
 * @spec openspec/specs/custom-token-sets/spec.md
 */

declare(strict_types=1);

namespace OCA\Thematiq\Service;

use OCA\Thematiq\Kernel\Contracts\AppIdentity;
use OCP\IConfig;

/**
 * A custom set's manifest entry, from appconfig rather than a shipped file,
 * decoded once per request. Split from DesignSystemService.
 *
 * Read straight from the appconfig key rather than through
 * CustomTokenSetService: that service reaches back into DesignSystemService,
 * and this lookup runs on every themed page render.
 *
 * @spec openspec/specs/custom-token-sets/spec.md
 */
final class CustomSetMetaReader {

	/**
	 * The admin-created sets' manifest, decoded once per request.
	 *
	 * @var array<string, mixed>|null
	 */
	private array|null $manifest = null;

	/**
	 * Constructor.
	 *
	 * @param IConfig $config Holds the manifest.
	 */
	public function __construct(
		private readonly IConfig $config,
	) {
	}//end __construct()

	/**
	 * The manifest entry of a custom set, which carries the design system it
	 * was created from.
	 *
	 * @param string $tokenSetId The token set identifier.
	 *
	 * @return array<string, mixed> The manifest entry, or [] when there is none.
	 *
	 * @spec openspec/specs/custom-token-sets/spec.md
	 */
	public function entry(string $tokenSetId): array {
		if (str_starts_with($tokenSetId, CustomTokenSetService::ID_PREFIX) === false) {
			return [];
		}

		$entry = ($this->manifest()[$tokenSetId] ?? []);
		if (is_array($entry) === false) {
			return [];
		}

		return $entry;
	}//end entry()

	/**
	 * The decoded manifest, empty when absent or malformed.
	 *
	 * @return array<string, mixed> The manifest.
	 *
	 * @spec openspec/specs/custom-token-sets/spec.md
	 */
	private function manifest(): array {
		if ($this->manifest === null) {
			$decoded = json_decode($this->config->getAppValue(AppIdentity::APP_ID, CustomTokenSetService::MANIFEST_KEY, '{}'), true);
			$this->manifest = [];
			if (is_array($decoded) === true) {
				$this->manifest = $decoded;
			}
		}

		return $this->manifest;
	}//end manifest()
}//end class
