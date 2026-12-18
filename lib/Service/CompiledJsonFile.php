<?php

/**
 * A shipped JSON file kept as a PHP array, so OPcache holds it between requests.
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
 * Writes and reads the compiled copy of a shipped JSON file.
 *
 * `token-sets.json` (about 100 KB) was decoded on every shell tokens and
 * document style read and on every themed page render, about half a MB of
 * arrays each time. The same data written as a PHP file returning an array
 * literal is kept by OPcache in shared memory: including it costs a request
 * no memory at all. The compiled copy (`<name>.compiled.php` next to
 * `<name>.json`) carries the hash of the JSON bytes it was made from and is
 * used only while that hash still matches, so a stale or missing copy falls
 * back to decoding the JSON and is never served in its place.
 *
 * Regenerate after changing the JSON: `composer compile:manifest`.
 *
 * @spec openspec/specs/token-sets/spec.md
 */
final class CompiledJsonFile {

	/**
	 * The hash algorithm that ties a compiled copy to its JSON bytes.
	 *
	 * @var string
	 */
	public const HASH_ALGO = 'xxh3';

	/**
	 * The compiled copy's path for a JSON file, or null for a path that has none.
	 *
	 * @param string $jsonPath The JSON file path.
	 *
	 * @return string|null `<name>.compiled.php` next to it.
	 *
	 * @spec openspec/specs/token-sets/spec.md
	 */
	public function pathFor(string $jsonPath): ?string {
		if (str_ends_with(haystack: $jsonPath, needle: '.json') === false) {
			return null;
		}

		return substr($jsonPath, 0, -5) . '.compiled.php';
	}//end pathFor()

	/**
	 * The compiled data for JSON bytes with this hash, or null when there is no current copy.
	 *
	 * @param string $jsonPath The JSON file path.
	 * @param string $hash The hash of the JSON file's bytes.
	 *
	 * @return array<mixed>|null The data, identical to decoding the JSON; null when missing, stale or damaged.
	 *
	 * @spec openspec/specs/token-sets/spec.md
	 */
	public function read(string $jsonPath, string $hash): ?array {
		$path = $this->pathFor(jsonPath: $jsonPath);
		if ($path === null || is_file($path) === false) {
			return null;
		}

		$compiled = (static fn (string $file): mixed => include $file)($path);

		return $this->currentData(compiled: $compiled, hash: $hash);
	}//end read()

	/**
	 * The data of a compiled copy when it is for this hash.
	 *
	 * @param mixed  $compiled The value the compiled file returned.
	 * @param string $hash     The hash of the JSON file's bytes.
	 *
	 * @return array<mixed>|null The data; null when the copy is damaged or stale.
	 */
	private function currentData(mixed $compiled, string $hash): array|null {
		if (is_array($compiled) === false || $this->hashMatches(compiled: $compiled, hash: $hash) === false) {
			return null;
		}

		$data = $compiled['data'] ?? null;

		return match (is_array($data)) {
			true => $data,
			default => null,
		};
	}//end currentData()

	/**
	 * Whether a compiled copy was made for this hash.
	 *
	 * @param array<mixed> $compiled The compiled copy.
	 * @param string       $hash     The hash of the JSON file's bytes.
	 *
	 * @return bool True when the hashes are equal.
	 */
	private function hashMatches(array $compiled, string $hash): bool {
		return ($compiled['hash'] ?? null) === $hash;
	}//end hashMatches()

	/**
	 * The PHP source of the compiled copy of JSON bytes.
	 *
	 * @param string $json The JSON file's bytes.
	 * @param string $source The JSON file's name, for the header.
	 *
	 * @return string|null The source; null when the JSON is not an array or object.
	 *
	 * @spec openspec/specs/token-sets/spec.md
	 */
	public function source(string $json, string $source): ?string {
		$data = json_decode($json, true);
		if (is_array($data) === false) {
			return null;
		}

		$hash = hash(algo: self::HASH_ALGO, data: $json);

		return "<?php\n\n"
			. "// SPDX-License-Identifier: EUPL-1.2\n"
			. "// SPDX-FileCopyrightText: 2026 Conduction B.V.\n"
			. "//\n"
			. '// GENERATED from ' . $source . " by `composer compile:manifest`; do not edit.\n"
			. "// Used only while its hash matches the JSON; see lib/Service/CompiledJsonFile.php.\n\n"
			. 'return [' . var_export(value: 'hash', return: true) . '=>' . var_export(value: $hash, return: true)
			. ',' . var_export(value: 'data', return: true) . '=>' . $this->export(value: $data) . "];\n";
	}//end source()

	/**
	 * A decoded JSON value as a compact PHP literal.
	 *
	 * @param mixed $value A value json_decode() returned.
	 *
	 * @return string The literal.
	 */
	private function export(mixed $value): string {
		if (is_array($value) === false) {
			return var_export(value: $value, return: true);
		}

		$parts = [];
		foreach ($value as $key => $item) {
			$parts[] = var_export(value: $key, return: true) . '=>' . $this->export(value: $item);
		}

		return '[' . implode(separator: ",\n", array: $parts) . ']';
	}//end export()
}//end class
