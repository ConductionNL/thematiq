<?php

/**
 * A JSON file decoded once per request, however many services read it.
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
 * @spec openspec/specs/token-sets/spec.md
 */

declare(strict_types=1);

namespace OCA\Thematiq\Service;

/**
 * Decodes a JSON file to arrays, sharing the result between readers of the same content.
 *
 * `token-sets.json` is about 100 KB; the design system, the runtime file
 * locator, the licence gate and the token set service each decoded it on
 * their own, two or three times on one shell tokens or document style read.
 * The decoded value is kept per path together with a hash of the bytes it
 * came from, so a changed file is decoded again and a reader never sees
 * stale content. PHP's copy-on-write lets every reader hold the same arrays.
 *
 * A file with a current compiled copy ({@see CompiledJsonFile}) is not
 * decoded at all: the copy is included instead, which OPcache answers from
 * shared memory without allocating the arrays again.
 *
 * @spec openspec/specs/token-sets/spec.md
 */
final class DecodedJsonFile {

	/**
	 * The last decoded value per path, with the hash of its bytes.
	 *
	 * @var array<string, array{hash: string, data: array<mixed>|null}>
	 */
	private static array $decoded = [];

	/**
	 * The file decoded to arrays.
	 *
	 * @param string $path The file path.
	 *
	 * @return array<mixed>|null The decoded value, or null when the file is missing, unreadable or not a JSON array or object.
	 *
	 * @spec openspec/specs/token-sets/spec.md
	 */
	public function read(string $path): ?array {
		$content = false;
		if (is_file($path) === true) {
			$content = file_get_contents($path);
		}

		if ($content === false) {
			return null;
		}

		$hash = hash(algo: CompiledJsonFile::HASH_ALGO, data: $content);
		if ((self::$decoded[$path]['hash'] ?? null) === $hash) {
			return self::$decoded[$path]['data'];
		}

		$data = (new CompiledJsonFile())->read(jsonPath: $path, hash: $hash);
		if ($data === null) {
			$data = json_decode($content, true);
		}

		if (is_array($data) === false) {
			$data = null;
		}

		self::$decoded[$path] = ['hash' => $hash, 'data' => $data];

		return $data;
	}//end read()
}//end class
