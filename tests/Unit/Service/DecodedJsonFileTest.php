<?php

/**
 * Unit tests for the JSON file decoded once per request.
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V.
 *
 * @spec openspec/specs/token-sets/spec.md
 */

declare(strict_types=1);

namespace OCA\Thematiq\Tests\Unit\Service;

use OCA\Thematiq\Service\DecodedJsonFile;
use PHPUnit\Framework\TestCase;

/**
 * Readers share one decode, and never a stale one.
 */
class DecodedJsonFileTest extends TestCase {

	/**
	 * The file under test.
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
		$this->path = sys_get_temp_dir() . '/thematiq-decoded-' . bin2hex(random_bytes(4)) . '.json';
	}//end setUp()

	/**
	 * Remove the file.
	 *
	 * @return void
	 */
	protected function tearDown(): void {
		@unlink($this->path);
		parent::tearDown();
	}//end tearDown()

	/**
	 * Two readers get the same value.
	 *
	 * @return void
	 */
	public function testReadersShareTheDecodedValue(): void {
		file_put_contents($this->path, '[{"id":"a"},{"id":"b"}]');

		$first = (new DecodedJsonFile())->read(path: $this->path);
		$this->assertSame(expected: [['id' => 'a'], ['id' => 'b']], actual: $first);
		$this->assertSame(expected: $first, actual: (new DecodedJsonFile())->read(path: $this->path));
	}//end testReadersShareTheDecodedValue()

	/**
	 * A rewrite with the same length in the same second is decoded again, not served stale.
	 *
	 * @return void
	 */
	public function testChangedContentOfTheSameSizeIsDecodedAgain(): void {
		file_put_contents($this->path, '[{"id":"a"}]');
		(new DecodedJsonFile())->read(path: $this->path);

		file_put_contents($this->path, '[{"id":"b"}]');
		$this->assertSame(expected: [['id' => 'b']], actual: (new DecodedJsonFile())->read(path: $this->path));
	}//end testChangedContentOfTheSameSizeIsDecodedAgain()

	/**
	 * Missing, damaged and scalar files read as null.
	 *
	 * @return void
	 */
	public function testMissingDamagedAndScalarFilesAreNull(): void {
		$this->assertNull(actual: (new DecodedJsonFile())->read(path: $this->path));

		file_put_contents($this->path, '{not json');
		$this->assertNull(actual: (new DecodedJsonFile())->read(path: $this->path));

		file_put_contents($this->path, '"text"');
		$this->assertNull(actual: (new DecodedJsonFile())->read(path: $this->path));

		file_put_contents($this->path, '{"x":1}');
		$this->assertSame(expected: ['x' => 1], actual: (new DecodedJsonFile())->read(path: $this->path));
	}//end testMissingDamagedAndScalarFilesAreNull()
}//end class
