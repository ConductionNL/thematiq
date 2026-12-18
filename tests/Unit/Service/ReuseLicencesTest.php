<?php

/**
 * Tests for ReuseLicences reading REUSE.toml.
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V.
 *
 * @category  Tests
 * @package   OCA\Thematiq
 * @author    Conduction <info@conduction.nl>
 * @copyright 2026 Conduction B.V.
 * @license   EUPL-1.2 https://joinup.ec.europa.eu/collection/eupl/eupl-text-eupl-12
 * @link      https://github.com/ConductionNL/thematiq
 */

declare(strict_types=1);

namespace OCA\Thematiq\Tests\Unit\Service;

use OCA\Thematiq\Service\ReuseLicences;
use PHPUnit\Framework\Attributes\CoversClass;
use PHPUnit\Framework\TestCase;

/**
 * A missing file reads as empty; an annotation without a licence or a path is skipped.
 */
#[CoversClass(ReuseLicences::class)]
final class ReuseLicencesTest extends TestCase {

	/**
	 * The app directory of the test.
	 *
	 * @var string
	 */
	private string $dir;

	/**
	 * Make an empty app directory.
	 *
	 * @return void
	 */
	protected function setUp(): void {
		$this->dir = sys_get_temp_dir() . '/reuse-' . uniqid();
		mkdir($this->dir);
	}//end setUp()

	/**
	 * Remove it.
	 *
	 * @return void
	 */
	protected function tearDown(): void {
		@unlink($this->dir . '/REUSE.toml');
		rmdir($this->dir);
	}//end tearDown()

	/**
	 * Without REUSE.toml there is nothing to read and no annotation.
	 *
	 * @return void
	 */
	public function testAMissingFileReadsAsEmpty(): void {
		$licences = new ReuseLicences();
		$this->assertSame(expected: '', actual: $licences->read(path: $this->dir . '/REUSE.toml'));
		$this->assertSame(expected: [], actual: $licences->annotations(appPath: $this->dir));
		$this->assertFalse($licences->stillSays(appPath: $this->dir, statement: ['source' => 'REUSE.toml', 'quote' => 'x']));
	}//end testAMissingFileReadsAsEmpty()

	/**
	 * An annotation that lacks its licence or its path is skipped; the complete one is kept.
	 *
	 * @return void
	 */
	public function testAnIncompleteAnnotationIsSkipped(): void {
		file_put_contents(
			$this->dir . '/REUSE.toml',
			"version = 1\n\n[[annotations]]\npath = \"a.svg\"\n\n[[annotations]]\nSPDX-License-Identifier = \"MIT\"\n\n"
			. "[[annotations]]\npath = [\"img/**\", \"b.svg\"]\nprecedence = \"override\"\nSPDX-License-Identifier = \"CC0-1.0\"\n"
		);

		$this->assertSame(
			expected: [['paths' => ['img/**', 'b.svg'], 'licence' => 'CC0-1.0', 'override' => true]],
			actual: (new ReuseLicences())->annotations(appPath: $this->dir)
		);
	}//end testAnIncompleteAnnotationIsSkipped()
}//end class
