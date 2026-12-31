<?php

/**
 * Unit tests for the reader of a custom token set's manifest entry.
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V.
 *
 * @spec openspec/specs/custom-token-sets/spec.md
 */

declare(strict_types=1);

namespace OCA\Thematiq\Tests\Unit\Service;

use OCA\Thematiq\Kernel\Contracts\AppIdentity;
use OCA\Thematiq\Service\CustomSetMetaReader;
use OCA\Thematiq\Service\CustomTokenSetService;
use OCP\IConfig;
use PHPUnit\Framework\TestCase;

/**
 * Only custom set ids have an entry, a malformed manifest reads as empty, and the manifest is decoded once.
 */
class CustomSetMetaReaderTest extends TestCase {

	/**
	 * A reader over an appconfig that holds the given manifest value.
	 *
	 * @param string $manifest The stored manifest value.
	 * @param int $reads The number of times the appconfig must be read.
	 *
	 * @return CustomSetMetaReader
	 */
	private function reader(string $manifest, int $reads = 1): CustomSetMetaReader {
		$config = $this->createMock(type: IConfig::class);
		$config->expects(matcher: $this->exactly(count: $reads))
			->method(constraint: 'getAppValue')
			->with(AppIdentity::APP_ID, CustomTokenSetService::MANIFEST_KEY, '{}')
			->willReturn(value: $manifest);

		return new CustomSetMetaReader(config: $config);
	}//end reader()

	/**
	 * The entry of a custom set carries the design system it was created from.
	 *
	 * @return void
	 */
	public function testACustomSetReturnsItsManifestEntry(): void {
		$id = CustomTokenSetService::ID_PREFIX . 'huisstijl';
		$reader = $this->reader(manifest: (string)json_encode([$id => ['design_system' => 'nldesign', 'label' => 'Huisstijl']]));

		$this->assertSame(expected: ['design_system' => 'nldesign', 'label' => 'Huisstijl'], actual: $reader->entry(tokenSetId: $id));
	}//end testACustomSetReturnsItsManifestEntry()

	/**
	 * A shipped set id has no entry, and the appconfig is not even read for it.
	 *
	 * @return void
	 */
	public function testAShippedSetIdHasNoEntry(): void {
		$reader = $this->reader(manifest: '{"nldesign":{"x":1}}', reads: 0);

		$this->assertSame(expected: [], actual: $reader->entry(tokenSetId: 'nldesign'));
	}//end testAShippedSetIdHasNoEntry()

	/**
	 * A custom id missing from the manifest, a non-array entry and a malformed manifest all read as empty.
	 *
	 * @return void
	 */
	public function testMissingAndMalformedDataReadAsEmpty(): void {
		$id = CustomTokenSetService::ID_PREFIX . 'huisstijl';

		$this->assertSame(expected: [], actual: $this->reader(manifest: '{}')->entry(tokenSetId: $id));
		$this->assertSame(expected: [], actual: $this->reader(manifest: (string)json_encode([$id => 'broken']))->entry(tokenSetId: $id));
		$this->assertSame(expected: [], actual: $this->reader(manifest: 'not json')->entry(tokenSetId: $id));
		$this->assertSame(expected: [], actual: $this->reader(manifest: '"a string"')->entry(tokenSetId: $id));
	}//end testMissingAndMalformedDataReadAsEmpty()

	/**
	 * The manifest is decoded once per request, however many entries are read.
	 *
	 * @return void
	 */
	public function testTheManifestIsReadOnce(): void {
		$first = CustomTokenSetService::ID_PREFIX . 'one';
		$second = CustomTokenSetService::ID_PREFIX . 'two';
		$reader = $this->reader(manifest: (string)json_encode([$first => ['label' => 'One'], $second => ['label' => 'Two']]), reads: 1);

		$this->assertSame(expected: ['label' => 'One'], actual: $reader->entry(tokenSetId: $first));
		$this->assertSame(expected: ['label' => 'Two'], actual: $reader->entry(tokenSetId: $second));
		$this->assertSame(expected: ['label' => 'One'], actual: $reader->entry(tokenSetId: $first));
	}//end testTheManifestIsReadOnce()
}//end class
