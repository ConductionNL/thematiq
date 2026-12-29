<?php

/**
 * Tests for TokenSetNotes.
 *
 * @category Test
 * @package  OCA\Thematiq\Tests\Unit\Service
 *
 * @author    Conduction Development Team <info@conduction.nl>
 * @copyright 2026 Conduction B.V.
 * @license   EUPL-1.2 https://joinup.ec.europa.eu/collection/eupl/eupl-text-eupl-12
 *
 * SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>
 * SPDX-License-Identifier: EUPL-1.2
 *
 * @link https://conduction.nl
 *
 * @spec openspec/specs/token-reference/spec.md#requirement-a-reference-page-carries-the-sets-notes
 */

declare(strict_types=1);

namespace OCA\Thematiq\Tests\Unit\Service;

use OCA\Thematiq\Service\TokenSetNotes;
use PHPUnit\Framework\TestCase;

/**
 * A set's note is the trimmed content of the file named after its id.
 */
class TokenSetNotesTest extends TestCase {

	/**
	 * A temporary app root.
	 *
	 * @var string
	 */
	private string $appPath = '';

	/**
	 * Make an app root with the notes directory.
	 *
	 * @return void
	 */
	protected function setUp(): void {
		parent::setUp();
		$this->appPath = sys_get_temp_dir() . '/thematiq-notes-' . bin2hex(random_bytes(4));
		mkdir(directory: $this->appPath . '/docs/reference/token-set-notes', permissions: 0777, recursive: true);

	}//end setUp()

	/**
	 * Remove the app root.
	 *
	 * @return void
	 */
	protected function tearDown(): void {
		foreach ((array)glob($this->appPath . '/docs/reference/token-set-notes/*') as $file) {
			@unlink(filename: $file);
		}

		@rmdir(directory: $this->appPath . '/docs/reference/token-set-notes');
		@rmdir(directory: $this->appPath . '/docs/reference');
		@rmdir(directory: $this->appPath . '/docs');
		@rmdir(directory: $this->appPath);
		parent::tearDown();

	}//end tearDown()

	/**
	 * The note of a set is the content of its own file, trimmed.
	 *
	 * @return void
	 */
	public function testReadsTheTrimmedNoteOfTheNamedSet(): void {
		file_put_contents(filename: $this->appPath . '/docs/reference/token-set-notes/vng.md', data: "\n  Use with care.\n\n");
		file_put_contents(filename: $this->appPath . '/docs/reference/token-set-notes/kvk.md', data: 'Other note');

		$this->assertSame(expected: 'Use with care.', actual: (new TokenSetNotes())->read(appPath: $this->appPath, id: 'vng'));

	}//end testReadsTheTrimmedNoteOfTheNamedSet()

	/**
	 * A set without a note file, and a note whose name only starts like the id, read as empty.
	 *
	 * @return void
	 */
	public function testUnknownSetReadsAsEmpty(): void {
		file_put_contents(filename: $this->appPath . '/docs/reference/token-set-notes/vng-extra.md', data: 'Not for vng');

		$this->assertSame(expected: '', actual: (new TokenSetNotes())->read(appPath: $this->appPath, id: 'vng'));
		$this->assertSame(expected: '', actual: (new TokenSetNotes())->read(appPath: $this->appPath . '/missing', id: 'vng'));

	}//end testUnknownSetReadsAsEmpty()
}//end class
