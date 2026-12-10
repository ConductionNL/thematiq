<?php

/**
 * TokenSetManifestFile: the entries of `token-sets.json`, or none.
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V.
 *
 * @spec openspec/specs/token-set-contrast-audit/spec.md#requirement-automated-contrast-audit-over-all-shipped-token-sets
 */

declare(strict_types=1);

namespace OCA\Thematiq\Tests\Unit\Service;

use OCA\Thematiq\Service\TokenSetManifestFile;
use PHPUnit\Framework\Attributes\CoversClass;
use PHPUnit\Framework\TestCase;

/**
 * A missing or unusable manifest has no entries; a list is returned as it is.
 */
#[CoversClass(TokenSetManifestFile::class)]
final class TokenSetManifestFileTest extends TestCase {

	/**
	 * The temporary app directory.
	 *
	 * @var string
	 */
	private string $appDir;

	/**
	 * Create the app directory.
	 *
	 * @return void
	 */
	protected function setUp(): void {
		parent::setUp();
		$this->appDir = sys_get_temp_dir() . '/thematiq-manifest-' . bin2hex(random_bytes(4));
		mkdir($this->appDir, 0777, true);
	}//end setUp()

	/**
	 * Remove the app directory.
	 *
	 * @return void
	 */
	protected function tearDown(): void {
		exec('rm -rf ' . escapeshellarg($this->appDir));
		parent::tearDown();
	}//end tearDown()

	/**
	 * Missing, not JSON, a JSON scalar, and a list.
	 *
	 * @return void
	 */
	public function testEntriesOfEachKindOfManifest(): void {
		$file = new TokenSetManifestFile();
		$this->assertSame(expected: [], actual: $file->entries(appPath: $this->appDir), message: 'missing');

		file_put_contents($this->appDir . '/token-sets.json', '{not json');
		$this->assertSame(expected: [], actual: $file->entries(appPath: $this->appDir), message: 'not JSON');

		file_put_contents($this->appDir . '/token-sets.json', '"a string"');
		$this->assertSame(expected: [], actual: $file->entries(appPath: $this->appDir), message: 'a scalar');

		file_put_contents($this->appDir . '/token-sets.json', '[{"id":"a"},{"id":"b"}]');
		$this->assertSame(expected: [['id' => 'a'], ['id' => 'b']], actual: $file->entries(appPath: $this->appDir));
	}//end testEntriesOfEachKindOfManifest()
}//end class
