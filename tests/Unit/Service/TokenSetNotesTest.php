<?php

/**
 * Unit tests for the editorial notes shipped per token set.
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V.
 *
 * @spec openspec/specs/token-reference/spec.md
 */

declare(strict_types=1);

namespace OCA\Thematiq\Tests\Unit\Service;

use OCA\Thematiq\Service\TokenSetNotes;
use PHPUnit\Framework\TestCase;

/**
 * A set's notes are its markdown file under docs/reference/token-set-notes, trimmed; no file is no notes.
 */
class TokenSetNotesTest extends TestCase {

	/**
	 * A fake app directory.
	 *
	 * @var string
	 */
	private string $app = '';

	/**
	 * An app directory with notes for kvk and a file of another type.
	 *
	 * @return void
	 */
	protected function setUp(): void {
		parent::setUp();
		$this->app = sys_get_temp_dir() . '/thematiq-notes-' . bin2hex(random_bytes(4));
		mkdir($this->app . '/docs/reference/token-set-notes', 0777, true);
		file_put_contents($this->app . '/docs/reference/token-set-notes/kvk.md', "\n# KVK\n\nBrand blue is the primary.\n\n");
		file_put_contents($this->app . '/docs/reference/token-set-notes/baarn.txt', 'not markdown');
	}//end setUp()

	/**
	 * Remove the app directory.
	 *
	 * @return void
	 */
	protected function tearDown(): void {
		foreach (glob($this->app . '/docs/reference/token-set-notes/*') as $file) {
			unlink($file);
		}

		rmdir($this->app . '/docs/reference/token-set-notes');
		rmdir($this->app . '/docs/reference');
		rmdir($this->app . '/docs');
		rmdir($this->app);
		parent::tearDown();
	}//end tearDown()

	/**
	 * The set's markdown file is read, trimmed.
	 *
	 * @return void
	 */
	public function testNotesAreTheSetsMarkdownTrimmed(): void {
		$this->assertSame(
			expected: "# KVK\n\nBrand blue is the primary.",
			actual: (new TokenSetNotes())->read(appPath: $this->app, id: 'kvk')
		);
	}//end testNotesAreTheSetsMarkdownTrimmed()

	/**
	 * A set without a markdown file, a file of another type, a partial id and a missing app have no notes.
	 *
	 * @return void
	 */
	public function testMissingNotesAreEmpty(): void {
		$notes = new TokenSetNotes();

		$this->assertSame(expected: '', actual: $notes->read(appPath: $this->app, id: 'zeeland'));
		$this->assertSame(expected: '', actual: $notes->read(appPath: $this->app, id: 'baarn'));
		$this->assertSame(expected: '', actual: $notes->read(appPath: $this->app, id: 'kv'));
		$this->assertSame(expected: '', actual: $notes->read(appPath: $this->app . '/missing', id: 'kvk'));
	}//end testMissingNotesAreEmpty()
}//end class
