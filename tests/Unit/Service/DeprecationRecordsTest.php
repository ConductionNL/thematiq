<?php

/**
 * Unit tests for DeprecationRecords, the stored deprecations of own tokens and their comments.
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V.
 *
 * @spec openspec/specs/token-deprecations/spec.md
 */

declare(strict_types=1);

namespace OCA\Thematiq\Tests\Unit\Service;

use OCA\Thematiq\Kernel\Contracts\AppIdentity;
use OCA\Thematiq\Service\DeprecationRecords;
use OCP\IConfig;
use PHPUnit\Framework\Attributes\CoversClass;
use PHPUnit\Framework\TestCase;

/**
 * Records round-trip through appconfig sorted by token; each record renders one comment line.
 *
 * @spec openspec/specs/token-deprecations/spec.md
 */
#[CoversClass(DeprecationRecords::class)]
final class DeprecationRecordsTest extends TestCase {

	/**
	 * In-memory app config values.
	 *
	 * @var array<string, string>
	 */
	private array $store = [];

	/**
	 * Build the records over a config stub backed by $store.
	 *
	 * @return DeprecationRecords
	 */
	private function records(): DeprecationRecords {
		$config = $this->createStub(type: IConfig::class);
		$config->method('getAppValue')->willReturnCallback(
			fn (string $app, string $key, $default = '') => ($this->store[$key] ?? $default)
		);
		$config->method('setAppValue')->willReturnCallback(
			function (string $app, string $key, $value): void {
				$this->store[$app . '/' . $key] = (string)$value;
				$this->store[$key] = (string)$value;
			}
		);

		return new DeprecationRecords(config: $config);
	}//end records()

	/**
	 * With nothing stored there are no records and no comments.
	 *
	 * @return void
	 */
	public function testNothingStoredMeansNoRecords(): void {
		$this->assertSame(expected: [], actual: $this->records()->all());
		$this->assertSame(expected: [], actual: $this->records()->comments());
	}//end testNothingStoredMeansNoRecords()

	/**
	 * A value that is not a JSON object reads as no records, and entries that are not maps are dropped.
	 *
	 * @return void
	 */
	public function testBrokenOrPartlyBrokenStorageIsReadSafely(): void {
		$this->store[DeprecationRecords::CONFIG_KEY] = 'not json';
		$this->assertSame(expected: [], actual: $this->records()->all());

		$this->store[DeprecationRecords::CONFIG_KEY] = '{"--a":{"severity":"error"},"--b":"stray","--c":3}';
		$this->assertSame(expected: ['--a' => ['severity' => 'error']], actual: $this->records()->all());
	}//end testBrokenOrPartlyBrokenStorageIsReadSafely()

	/**
	 * Saved records are stored under the app's key, sorted by token name, slashes unescaped.
	 *
	 * @return void
	 */
	public function testSaveStoresTheRecordsSortedByToken(): void {
		$records = $this->records();
		$records->save(records: ['--z' => ['replacement' => 'url(a/b)'], '--a' => ['severity' => 'info']]);

		$this->assertSame(
			expected: '{"--a":{"severity":"info"},"--z":{"replacement":"url(a/b)"}}',
			actual: $this->store[AppIdentity::APP_ID . '/' . DeprecationRecords::CONFIG_KEY]
		);
		$this->assertSame(expected: ['--a', '--z'], actual: array_keys($records->all()));
	}//end testSaveStoresTheRecordsSortedByToken()

	/**
	 * A comment names the severity, the replacement and the removal date, leaving out what is blank.
	 *
	 * @return void
	 */
	public function testEachRecordRendersOneCommentLine(): void {
		$this->store[DeprecationRecords::CONFIG_KEY] = (string)json_encode(
			[
				'--full' => ['severity' => 'error', 'replacement' => '--nldesign-org-brand-accent', 'removalDate' => '2027-03-01'],
				'--use' => ['replacement' => '--new'],
				'--date' => ['severity' => 'info', 'removalDate' => '2027-06-01', 'replacement' => ''],
				'--bare' => [],
			]
		);

		$this->assertSame(
			expected: [
				'--full' => 'deprecated (error): use --nldesign-org-brand-accent, removal 2027-03-01',
				'--use' => 'deprecated (warning): use --new',
				'--date' => 'deprecated (info): removal 2027-06-01',
				'--bare' => 'deprecated (warning)',
			],
			actual: $this->records()->comments()
		);
	}//end testEachRecordRendersOneCommentLine()
}//end class
