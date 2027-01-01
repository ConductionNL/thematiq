<?php

/**
 * Unit tests for DarkPins, the dark values an uploaded token set keeps in the runtime store.
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V.
 *
 * @spec openspec/specs/dark-colours-from-a-file/spec.md#requirement-dark-colours-from-a-file-are-kept
 */

declare(strict_types=1);

namespace OCA\Thematiq\Tests\Unit\Service;

use OCA\Thematiq\Service\DarkPins;
use OCA\Thematiq\Service\RuntimeFile\RuntimeFileStore;
use PHPUnit\Framework\TestCase;

/**
 * Only an uploaded (`custom-`) set keeps pins; they are written sorted and read back unchanged.
 */
class DarkPinsTest extends TestCase {

	/**
	 * Build a store double that keeps files in the returned array.
	 *
	 * @param array<string, string> $files The files, by name (by reference).
	 *
	 * @return RuntimeFileStore The in-memory store.
	 */
	private function store(array &$files): RuntimeFileStore {
		return new class($files) implements RuntimeFileStore {

			/**
			 * Constructor.
			 *
			 * @param array<string, string> $files The files, by name.
			 */
			public function __construct(private array &$files) {
			}//end __construct()

			/**
			 * Read a file.
			 *
			 * @param string $name The name.
			 *
			 * @return string|null The content.
			 */
			public function read(string $name): ?string {
				return ($this->files[$name] ?? null);
			}//end read()

			/**
			 * Write a file.
			 *
			 * @param string $name    The name.
			 * @param string $content The content.
			 *
			 * @return void
			 */
			public function write(string $name, string $content): void {
				$this->files[$name] = $content;
			}//end write()

			/**
			 * Whether a file exists.
			 *
			 * @param string $name The name.
			 *
			 * @return bool True when present.
			 */
			public function exists(string $name): bool {
				return isset($this->files[$name]);
			}//end exists()

			/**
			 * Delete a file.
			 *
			 * @param string $name The name.
			 *
			 * @return void
			 */
			public function delete(string $name): void {
				unset($this->files[$name]);
			}//end delete()

			/**
			 * List a directory.
			 *
			 * @param string $directory The directory.
			 *
			 * @return array<int, string> The names.
			 */
			public function listDirectory(string $directory): array {
				return array_keys($this->files);
			}//end listDirectory()

			/**
			 * A revision.
			 *
			 * @param string $name The name.
			 *
			 * @return string The revision.
			 */
			public function revision(string $name): string {
				return md5($this->files[$name] ?? '');
			}//end revision()
		};
	}//end store()

	/**
	 * Pins are written sorted into one :root block and read back as the same map.
	 *
	 * @return void
	 */
	public function testWritesSortedRootBlockAndReadsItBack(): void {
		$files = [];
		$pins = new DarkPins(store: $this->store($files));

		$pins->write(setId: 'custom-acme', declarations: ['--z-token' => '#111111', '--a-token' => '#222222']);

		$this->assertSame([DarkPins::DIR . 'custom-acme.css'], array_keys($files));
		$this->assertSame(":root {\n\t--a-token: #222222;\n\t--z-token: #111111;\n}\n", $files[DarkPins::DIR . 'custom-acme.css']);
		$this->assertSame(['--a-token' => '#222222', '--z-token' => '#111111'], $pins->read(setId: 'custom-acme'));
	}//end testWritesSortedRootBlockAndReadsItBack()

	/**
	 * Writing an empty map removes the set's file.
	 *
	 * @return void
	 */
	public function testEmptyMapRemovesThePins(): void {
		$files = [];
		$pins = new DarkPins(store: $this->store($files));
		$pins->write(setId: 'custom-acme', declarations: ['--a' => '#000000']);

		$pins->write(setId: 'custom-acme', declarations: []);

		$this->assertSame([], $files);
		$this->assertSame([], $pins->read(setId: 'custom-acme'));
	}//end testEmptyMapRemovesThePins()

	/**
	 * A shipped set authors its own dark values: nothing is written, read or deleted for it.
	 *
	 * @return void
	 */
	public function testShippedSetIsNeverTouched(): void {
		$files = [DarkPins::DIR . 'rijkshuisstijl.css' => ":root {\n\t--a: #000000;\n}\n"];
		$pins = new DarkPins(store: $this->store($files));

		$pins->write(setId: 'rijkshuisstijl', declarations: ['--b' => '#ffffff']);
		$this->assertSame([], $pins->read(setId: 'rijkshuisstijl'));
		$pins->delete(setId: 'rijkshuisstijl');

		$this->assertSame([DarkPins::DIR . 'rijkshuisstijl.css'], array_keys($files));
		$this->assertStringContainsString('--a: #000000', $files[DarkPins::DIR . 'rijkshuisstijl.css']);
	}//end testShippedSetIsNeverTouched()

	/**
	 * A set without a file reads as no pins, and deleting it is harmless.
	 *
	 * @return void
	 */
	public function testMissingFileReadsEmpty(): void {
		$files = [];
		$pins = new DarkPins(store: $this->store($files));

		$this->assertSame([], $pins->read(setId: 'custom-none'));
		$pins->delete(setId: 'custom-none');
		$this->assertSame([], $files);
	}//end testMissingFileReadsEmpty()
}//end class
