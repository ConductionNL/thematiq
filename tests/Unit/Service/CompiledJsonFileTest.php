<?php

/**
 * Unit tests for the compiled copy of a shipped JSON file.
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V.
 *
 * @spec openspec/specs/token-sets/spec.md
 */

declare(strict_types=1);

namespace OCA\Thematiq\Tests\Unit\Service;

use OCA\Thematiq\Service\CompiledJsonFile;
use OCA\Thematiq\Service\DecodedJsonFile;
use PHPUnit\Framework\TestCase;

/**
 * The compiled copy is used only while it matches the JSON bytes.
 */
class CompiledJsonFileTest extends TestCase {

	/**
	 * The JSON file under test.
	 *
	 * @var string
	 */
	private string $path = '';

	/**
	 * A fresh path per test.
	 *
	 * @return void
	 */
	protected function setUp(): void {
		parent::setUp();
		$this->path = sys_get_temp_dir() . '/thematiq-compiled-' . bin2hex(random_bytes(4)) . '.json';
	}//end setUp()

	/**
	 * Remove both files.
	 *
	 * @return void
	 */
	protected function tearDown(): void {
		@unlink($this->path);
		@unlink((string)(new CompiledJsonFile())->pathFor(jsonPath: $this->path));
		parent::tearDown();
	}//end tearDown()

	/**
	 * Write a JSON file and its compiled copy.
	 *
	 * @param string $json The JSON bytes.
	 *
	 * @return void
	 */
	private function writeBoth(string $json): void {
		$compiler = new CompiledJsonFile();
		file_put_contents($this->path, $json);
		file_put_contents((string)$compiler->pathFor(jsonPath: $this->path), (string)$compiler->source(json: $json, source: 'test.json'));
	}//end writeBoth()

	/**
	 * The compiled data is identical to json_decode, types included.
	 *
	 * @return void
	 */
	public function testTheCopyHoldsExactlyTheDecodedValue(): void {
		$json = '[{"id":"a","n":1,"f":1.5,"z":0.1,"whole":2.0,"t":true,"x":null,"s":"it\'s \\"q\\" \\\\ $x {$y}","o":{},"l":[]},{"id":"b","nested":{"k":["v"]}}]';
		$this->writeBoth(json: $json);

		$this->assertSame(
			expected: json_decode($json, true),
			actual: (new CompiledJsonFile())->read(jsonPath: $this->path, hash: hash(algo: CompiledJsonFile::HASH_ALGO, data: $json))
		);
	}//end testTheCopyHoldsExactlyTheDecodedValue()

	/**
	 * A copy made from other bytes, a missing copy and a damaged copy read as null.
	 *
	 * @return void
	 */
	public function testAStaleMissingOrDamagedCopyIsNotUsed(): void {
		$compiler = new CompiledJsonFile();
		$this->assertNull(actual: $compiler->read(jsonPath: $this->path, hash: 'any'));

		$this->writeBoth(json: '[{"id":"a"}]');
		$this->assertNull(actual: $compiler->read(jsonPath: $this->path, hash: hash(algo: CompiledJsonFile::HASH_ALGO, data: '[{"id":"b"}]')));

		file_put_contents((string)$compiler->pathFor(jsonPath: $this->path), "<?php\nreturn 'text';\n");
		$this->assertNull(actual: $compiler->read(jsonPath: $this->path, hash: hash(algo: CompiledJsonFile::HASH_ALGO, data: '[{"id":"a"}]')));
	}//end testAStaleMissingOrDamagedCopyIsNotUsed()

	/**
	 * Only a `.json` path has a copy, and JSON that is not an array or object compiles to nothing.
	 *
	 * @return void
	 */
	public function testOnlyJsonArraysAndObjectsCompile(): void {
		$compiler = new CompiledJsonFile();
		$this->assertNull(actual: $compiler->pathFor(jsonPath: '/tmp/token-sets.txt'));
		$this->assertSame(expected: '/tmp/token-sets.compiled.php', actual: $compiler->pathFor(jsonPath: '/tmp/token-sets.json'));
		$this->assertNull(actual: $compiler->source(json: '"text"', source: 'x.json'));
		$this->assertNull(actual: $compiler->source(json: '{broken', source: 'x.json'));
	}//end testOnlyJsonArraysAndObjectsCompile()

	/**
	 * The reader takes a current copy instead of decoding, and decodes again once the JSON changes.
	 *
	 * @return void
	 */
	public function testTheReaderUsesACurrentCopyAndFallsBackWhenTheJsonChanges(): void {
		$compiler = new CompiledJsonFile();
		$json = '[{"id":"a"}]';
		file_put_contents($this->path, $json);
		// A copy whose data differs from the JSON, to see which one the reader returns.
		file_put_contents(
			(string)$compiler->pathFor(jsonPath: $this->path),
			"<?php\nreturn ['hash' => '" . hash(algo: CompiledJsonFile::HASH_ALGO, data: $json) . "', 'data' => [['id' => 'from-copy']]];\n"
		);
		$this->assertSame(expected: [['id' => 'from-copy']], actual: (new DecodedJsonFile())->read(path: $this->path));

		file_put_contents($this->path, '[{"id":"b"}]');
		$this->assertSame(expected: [['id' => 'b']], actual: (new DecodedJsonFile())->read(path: $this->path));
	}//end testTheReaderUsesACurrentCopyAndFallsBackWhenTheJsonChanges()
}//end class
