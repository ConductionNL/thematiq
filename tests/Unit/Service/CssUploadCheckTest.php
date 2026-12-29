<?php

/**
 * Unit tests for the checks on an uploaded CSS file.
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V.
 *
 * @spec openspec/specs/token-import-export/spec.md
 */

declare(strict_types=1);

namespace OCA\Thematiq\Tests\Unit\Service;

use OCA\Thematiq\Service\CssUploadCheck;
use PHPUnit\Framework\TestCase;

/**
 * An upload is refused when missing, too large, not named .css or not text by its content.
 */
class CssUploadCheckTest extends TestCase {

	/**
	 * The temporary file standing in for the upload.
	 *
	 * @var string
	 */
	private string $tmp = '';

	/**
	 * A fresh temporary file per test.
	 *
	 * @return void
	 */
	protected function setUp(): void {
		parent::setUp();
		$this->tmp = sys_get_temp_dir() . '/thematiq-upload-' . bin2hex(random_bytes(4));
		file_put_contents($this->tmp, ":root {\n  --nldesign-color-primary: #154273;\n}\n");
	}//end setUp()

	/**
	 * Remove the file.
	 *
	 * @return void
	 */
	protected function tearDown(): void {
		@unlink($this->tmp);
		parent::tearDown();
	}//end tearDown()

	/**
	 * The upload array PHP hands over, for the temporary file.
	 *
	 * @param string $name The client's file name.
	 * @param int    $size The reported size in bytes.
	 *
	 * @return array<string, mixed>
	 */
	private function upload(string $name='theme.css', int $size=100): array {
		return ['name' => $name, 'tmp_name' => $this->tmp, 'size' => $size];
	}//end upload()

	/**
	 * A small .css file with text content passes, whatever the case of its extension.
	 *
	 * @return void
	 */
	public function testCssFilePasses(): void {
		$this->assertNull(actual: (new CssUploadCheck())->refusal(file: $this->upload()));
		$this->assertNull(actual: (new CssUploadCheck())->refusal(file: $this->upload(name: 'THEME.CSS', size: (256 * 1024))));
	}//end testCssFilePasses()

	/**
	 * No upload, or one without a temporary file, is a 400.
	 *
	 * @return void
	 */
	public function testMissingUploadIsRefused(): void {
		foreach ([null, [], ['name' => 'theme.css']] as $file) {
			$refusal = (new CssUploadCheck())->refusal(file: $file);
			$this->assertSame(expected: [400, 'No file uploaded'], actual: [$refusal?->status, $refusal?->error]);
		}
	}//end testMissingUploadIsRefused()

	/**
	 * One byte over 256 KB is a 413.
	 *
	 * @return void
	 */
	public function testTooLargeIsRefused(): void {
		$refusal = (new CssUploadCheck())->refusal(file: $this->upload(size: (256 * 1024 + 1)));

		$this->assertSame(expected: 413, actual: $refusal?->status);
	}//end testTooLargeIsRefused()

	/**
	 * Another extension, or a binary file named .css, is a 415.
	 *
	 * @return void
	 */
	public function testWrongTypeIsRefused(): void {
		$refusal = (new CssUploadCheck())->refusal(file: $this->upload(name: 'theme.scss'));
		$this->assertSame(expected: [415, 'Only .css files are accepted'], actual: [$refusal?->status, $refusal?->error]);

		$png = 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';
		file_put_contents($this->tmp, base64_decode($png));
		$refusal = (new CssUploadCheck())->refusal(file: $this->upload());
		$this->assertSame(expected: [415, 'File does not appear to be a CSS file'], actual: [$refusal?->status, $refusal?->error]);
	}//end testWrongTypeIsRefused()
}//end class
