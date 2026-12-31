<?php

/**
 * Tests for UploadRefusal.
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
 *
 * @spec openspec/specs/token-import-export/spec.md
 */

declare(strict_types=1);

namespace OCA\Thematiq\Tests\Unit\Service;

use OCA\Thematiq\Service\CssUploadCheck;
use OCA\Thematiq\Service\UploadRefusal;
use PHPUnit\Framework\Attributes\CoversClass;
use PHPUnit\Framework\Attributes\UsesClass;
use PHPUnit\Framework\TestCase;

/**
 * A refusal keeps the status and message it was given, and the upload check hands out exactly these.
 */
#[CoversClass(UploadRefusal::class)]
#[UsesClass(CssUploadCheck::class)]
final class UploadRefusalTest extends TestCase {

	/**
	 * The status and message are exposed as given.
	 *
	 * @return void
	 */
	public function testKeepsTheStatusAndTheMessageAsGiven(): void {
		$refusal = new UploadRefusal(status: 413, error: 'File exceeds the 256 KB size limit');

		$this->assertSame(expected: 413, actual: $refusal->status);
		$this->assertSame(expected: 'File exceeds the 256 KB size limit', actual: $refusal->error);
	}//end testKeepsTheStatusAndTheMessageAsGiven()

	/**
	 * A refusal cannot be changed after it is made.
	 *
	 * @return void
	 */
	public function testTheStatusCannotBeChangedAfterwards(): void {
		$refusal = new UploadRefusal(status: 400, error: 'No file uploaded');

		$this->expectException(exception: \Error::class);
		$refusal->status = 200;
	}//end testTheStatusCannotBeChangedAfterwards()

	/**
	 * A missing file is refused as a 400 and an oversized one as a 413, each with its own message.
	 *
	 * @return void
	 */
	public function testTheUploadCheckRefusesAMissingAndAnOversizedFile(): void {
		$check = new CssUploadCheck();

		$missing = $check->refusal(file: []);
		$this->assertInstanceOf(expected: UploadRefusal::class, actual: $missing);
		$this->assertSame(expected: 400, actual: $missing->status);
		$this->assertSame(expected: 'No file uploaded', actual: $missing->error);

		$large = $check->refusal(file: ['tmp_name' => '/tmp/x.css', 'name' => 'x.css', 'size' => (256 * 1024) + 1]);
		$this->assertInstanceOf(expected: UploadRefusal::class, actual: $large);
		$this->assertSame(expected: 413, actual: $large->status);
	}//end testTheUploadCheckRefusesAMissingAndAnOversizedFile()

	/**
	 * A file that is not named .css is refused as a 415 before its content is read.
	 *
	 * @return void
	 */
	public function testTheUploadCheckRefusesAFileThatIsNotNamedCss(): void {
		$refusal = (new CssUploadCheck())->refusal(file: ['tmp_name' => '/nonexistent', 'name' => 'theme.txt', 'size' => 10]);

		$this->assertInstanceOf(expected: UploadRefusal::class, actual: $refusal);
		$this->assertSame(expected: 415, actual: $refusal->status);
		$this->assertSame(expected: 'Only .css files are accepted', actual: $refusal->error);
	}//end testTheUploadCheckRefusesAFileThatIsNotNamedCss()
}//end class
