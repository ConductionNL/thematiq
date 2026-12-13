<?php

/**
 * The shipped compiled copy of token-sets.json is current.
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V.
 *
 * @spec openspec/specs/token-sets/spec.md
 */

declare(strict_types=1);

namespace OCA\Thematiq\Tests\Unit;

use OCA\Thematiq\Service\CompiledJsonFile;
use PHPUnit\Framework\TestCase;

/**
 * A stale copy is never served (the reader falls back to the JSON), but then
 * every request decodes the manifest again; this keeps the shipped copy current.
 */
class CompiledManifestTest extends TestCase {

	/**
	 * token-sets.compiled.php is exactly what the generator writes for token-sets.json.
	 *
	 * @return void
	 */
	public function testTheCompiledManifestIsCurrent(): void {
		$root = dirname(__DIR__, 2);
		$compiler = new CompiledJsonFile();
		$expected = $compiler->source(json: (string)file_get_contents($root . '/token-sets.json'), source: 'token-sets.json');

		$this->assertSame(
			expected: $expected,
			actual: @file_get_contents($root . '/token-sets.compiled.php'),
			message: 'token-sets.compiled.php is stale: run `composer compile:manifest` (or bash scripts/token-set-gate.sh) and commit it.'
		);
	}//end testTheCompiledManifestIsCurrent()

	/**
	 * The compiled data is identical to decoding the JSON.
	 *
	 * @return void
	 */
	public function testTheCompiledManifestHoldsTheDecodedJson(): void {
		$root = dirname(__DIR__, 2);
		$json = (string)file_get_contents($root . '/token-sets.json');

		$this->assertSame(
			expected: json_decode($json, true),
			actual: (new CompiledJsonFile())->read(jsonPath: $root . '/token-sets.json', hash: hash(algo: CompiledJsonFile::HASH_ALGO, data: $json))
		);
	}//end testTheCompiledManifestHoldsTheDecodedJson()
}//end class
