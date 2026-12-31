<?php

/**
 * Unit tests for the JSON manifest read as entries indexed by id.
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V.
 *
 * @spec openspec/specs/token-sets/spec.md
 */

declare(strict_types=1);

namespace OCA\Thematiq\Tests\Unit\Service;

use OCA\Thematiq\Service\IndexedJsonManifest;
use PHPUnit\Framework\TestCase;

/**
 * A shipped manifest is read as its entries keyed by their id.
 */
class IndexedJsonManifestTest extends TestCase {

	/**
	 * The manifest file under test.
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
		$this->path = sys_get_temp_dir() . '/thematiq-indexed-' . bin2hex(random_bytes(4)) . '.json';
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
	 * Every entry is keyed by its id, in file order, with its fields intact.
	 *
	 * @return void
	 */
	public function testEntriesAreKeyedByTheirId(): void {
		file_put_contents($this->path, '[{"id":"kvk","name":"KVK"},{"id":"baarn","name":"Baarn"}]');

		$read = (new IndexedJsonManifest())->read(path: $this->path);

		$this->assertSame(
			expected: [
				'kvk'   => ['id' => 'kvk', 'name' => 'KVK'],
				'baarn' => ['id' => 'baarn', 'name' => 'Baarn'],
			],
			actual: $read
		);
	}//end testEntriesAreKeyedByTheirId()

	/**
	 * An entry without an id is left out; the others stay.
	 *
	 * @return void
	 */
	public function testEntryWithoutIdIsLeftOut(): void {
		file_put_contents($this->path, '[{"name":"no id"},{"id":"zeeland"}]');

		$this->assertSame(
			expected: ['zeeland' => ['id' => 'zeeland']],
			actual: (new IndexedJsonManifest())->read(path: $this->path)
		);
	}//end testEntryWithoutIdIsLeftOut()

	/**
	 * Two entries with the same id: the later one wins.
	 *
	 * @return void
	 */
	public function testLaterEntryWithTheSameIdWins(): void {
		file_put_contents($this->path, '[{"id":"a","v":1},{"id":"a","v":2}]');

		$this->assertSame(
			expected: ['a' => ['id' => 'a', 'v' => 2]],
			actual: (new IndexedJsonManifest())->read(path: $this->path)
		);
	}//end testLaterEntryWithTheSameIdWins()

	/**
	 * A missing or damaged file reads as no entries.
	 *
	 * @return void
	 */
	public function testMissingOrDamagedFileReadsAsEmpty(): void {
		$this->assertSame(expected: [], actual: (new IndexedJsonManifest())->read(path: $this->path));

		file_put_contents($this->path, '{not json');
		$this->assertSame(expected: [], actual: (new IndexedJsonManifest())->read(path: $this->path));
	}//end testMissingOrDamagedFileReadsAsEmpty()
}//end class
