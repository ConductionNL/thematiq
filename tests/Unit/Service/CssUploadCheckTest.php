<?php

/**
 * Tests for CssUploadCheck.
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
 * @spec openspec/specs/token-import-export/spec.md
 */

declare(strict_types=1);

namespace OCA\Thematiq\Tests\Unit\Service;

use OCA\Thematiq\Service\CssUploadCheck;
use PHPUnit\Framework\TestCase;

/**
 * An uploaded CSS file is refused for no file, a size over 256 KB, another extension or a non-CSS content type.
 */
class CssUploadCheckTest extends TestCase {

	/**
	 * The temporary files made by a test.
	 *
	 * @var array<int, string>
	 */
	private array $files = [];

	/**
	 * Remove the temporary files.
	 *
	 * @return void
	 */
	protected function tearDown(): void {
		foreach ($this->files as $file) {
			@unlink(filename: $file);
		}

		parent::tearDown();

	}//end tearDown()

	/**
	 * An upload entry for a temporary file with the given content.
	 *
	 * @param string $name    The client file name.
	 * @param string $content The content.
	 * @param int    $size    The reported size.
	 *
	 * @return array<string, mixed>
	 */
	private function upload(string $name, string $content, int $size = 10): array {
		$path = (string)tempnam(directory: sys_get_temp_dir(), prefix: 'cssup');
		file_put_contents(filename: $path, data: $content);
		$this->files[] = $path;

		return ['name' => $name, 'tmp_name' => $path, 'size' => $size];

	}//end upload()

	/**
	 * No upload, or one without a temporary file, is a 400.
	 *
	 * @return void
	 */
	public function testNoFileIsRefusedWith400(): void {
		$check = new CssUploadCheck();

		$this->assertSame(expected: 400, actual: $check->refusal(file: null)->status);
		$this->assertSame(expected: 400, actual: $check->refusal(file: [])->status);
		$this->assertSame(expected: 'No file uploaded', actual: $check->refusal(file: ['name' => 'a.css'])->error);

	}//end testNoFileIsRefusedWith400()

	/**
	 * A file over 256 KB is a 413; exactly 256 KB passes the size rule.
	 *
	 * @return void
	 */
	public function testOversizeFileIsRefusedWith413(): void {
		$check = new CssUploadCheck();

		$this->assertSame(expected: 413, actual: $check->refusal(file: $this->upload(name: 'a.css', content: 'a{}', size: 262145))->status);
		$this->assertNull(actual: $check->refusal(file: $this->upload(name: 'a.css', content: 'a{}', size: 262144)));

	}//end testOversizeFileIsRefusedWith413()

	/**
	 * A file that does not end in .css is a 415, whatever its content, and the extension check ignores case.
	 *
	 * @return void
	 */
	public function testOtherExtensionIsRefusedWith415(): void {
		$check = new CssUploadCheck();

		$refusal = $check->refusal(file: $this->upload(name: 'theme.txt', content: 'a{}'));
		$this->assertSame(expected: 415, actual: $refusal->status);
		$this->assertSame(expected: 'Only .css files are accepted', actual: $refusal->error);
		$this->assertNull(actual: $check->refusal(file: $this->upload(name: 'THEME.CSS', content: 'a{}')));

	}//end testOtherExtensionIsRefusedWith415()

	/**
	 * A .css file whose detected content type is not text is a 415.
	 *
	 * @return void
	 */
	public function testBinaryContentIsRefusedWith415(): void {
		$check = new CssUploadCheck();

		$refusal = $check->refusal(file: $this->upload(name: 'theme.css', content: "GIF89a\x01\x00\x01\x00\x80\x00\x00"));

		$this->assertSame(expected: 415, actual: $refusal->status);
		$this->assertSame(expected: 'File does not appear to be a CSS file', actual: $refusal->error);

	}//end testBinaryContentIsRefusedWith415()
}//end class
