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
		$content = self::contentOf(path: $path);
		if ($content === false) {
			return null;
		}

		$hash = hash(algo: CompiledJsonFile::HASH_ALGO, data: $content);
		if ((self::$decoded[$path]['hash'] ?? null) === $hash) {
			return self::$decoded[$path]['data'];
		}

		$data = $this->decode(path: $path, file: ['hash' => $hash, 'content' => $content]);

		self::$decoded[$path] = ['hash' => $hash, 'data' => $data];

		return $data;
	}//end read()

	/**
	 * The file's bytes, or false when it is missing or unreadable.
	 *
	 * @param string $path The file path.
	 *
	 * @return string|false The content.
	 *
	 * @spec openspec/specs/token-sets/spec.md
	 */
	private static function contentOf(string $path): string|false {
		if (is_file($path) === false) {
			return false;
		}

		return file_get_contents($path);
	}//end contentOf()

	/**
	 * Decode a file's content: from its compiled copy when one matches the hash, else as JSON.
	 *
	 * @param string $path The file path.
	 * @param array{hash: string, content: string} $file The content and its hash.
	 *
	 * @return array<mixed>|null The decoded value, or null when it is not a JSON array or object.
	 */
	private function decode(string $path, array $file): ?array {
		$data = (new CompiledJsonFile())->read(jsonPath: $path, hash: $file['hash']);
		if ($data === null) {
			$data = json_decode($file['content'], true);
		}

		if (is_array($data) === false) {
			return null;
		}

		return $data;
	}//end decode()
}//end class
