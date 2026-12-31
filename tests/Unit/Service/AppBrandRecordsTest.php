<?php

/**
 * Unit tests for the stored app brands.
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V.
 *
 * @spec openspec/specs/per-app-theming/spec.md
 */

declare(strict_types=1);

namespace OCA\Thematiq\Tests\Unit\Service;

use OCA\Thematiq\Service\AppBrandRecords;
use OCP\IConfig;
use PHPUnit\Framework\TestCase;
use stdClass;

/**
 * The stored map is read cleaned, written as one object, and a bundle section is checked before it is applied.
 */
final class AppBrandRecordsTest extends TestCase {

	/**
	 * The stored app config value of the brands.
	 *
	 * @var string
	 */
	private string $stored = '{}';

	/**
	 * Build the records over an app config that holds `$stored`.
	 *
	 * @return AppBrandRecords The records.
	 */
	private function records(): AppBrandRecords {
		$config = $this->createStub(IConfig::class);
		$config->method('getAppValue')->willReturnCallback(fn (string $app, string $key, string $default = ''): string => $this->stored);
		$config->method('setAppValue')->willReturnCallback(
			function (string $app, string $key, string $value): void {
				$this->stored = $value;
			}
		);

		return new AppBrandRecords(config: $config);
	}//end records()

	/**
	 * Brands without a string set, and anything that is not a brand, are left out; logos must be arrays.
	 *
	 * @return void
	 */
	public function testAllReadsTheBrandsCleaned(): void {
		$this->stored = (string)json_encode(
			[
				'files' => ['tokenSet' => 'zuiddrecht', 'logoLarge' => ['url' => 'a.svg'], 'logoSmall' => 'not-an-array'],
				'mail' => ['tokenSet' => 7],
				'talk' => 'broken',
				'deck' => ['tokenSet' => 'nextcloud'],
			]
		);

		$this->assertSame(
			expected: [
				'files' => ['tokenSet' => 'zuiddrecht', 'logoLarge' => ['url' => 'a.svg'], 'logoSmall' => null],
				'deck' => ['tokenSet' => 'nextcloud', 'logoLarge' => null, 'logoSmall' => null],
			],
			actual: $this->records()->all()
		);
	}//end testAllReadsTheBrandsCleaned()

	/**
	 * A stored value that is not a JSON map reads as no brands.
	 *
	 * @return void
	 */
	public function testAllReadsNothingFromBrokenStorage(): void {
		$this->stored = '{not json';
		$this->assertSame(expected: [], actual: $this->records()->all());

		$this->stored = '"text"';
		$this->assertSame(expected: [], actual: $this->records()->all());
	}//end testAllReadsNothingFromBrokenStorage()

	/**
	 * Saving writes the map as an object, also when it is empty, and it reads back.
	 *
	 * @return void
	 */
	public function testSaveWritesAnObjectEvenWhenEmpty(): void {
		$records = $this->records();

		$records->save(brands: []);
		$this->assertSame(expected: '{}', actual: $this->stored);

		$records->save(brands: ['files' => ['tokenSet' => 'zuiddrecht']]);
		$this->assertSame(expected: ['files' => ['tokenSet' => 'zuiddrecht', 'logoLarge' => null, 'logoSmall' => null]], actual: $records->all());
	}//end testSaveWritesAnObjectEvenWhenEmpty()

	/**
	 * A new set keeps the logos the app already had, or none.
	 *
	 * @return void
	 */
	public function testWithLogosKeepsTheStoredLogos(): void {
		$records = $this->records();

		$this->assertSame(
			expected: ['tokenSet' => 'new', 'logoLarge' => ['url' => 'a.svg'], 'logoSmall' => null],
			actual: $records->withLogos(stored: ['tokenSet' => 'old', 'logoLarge' => ['url' => 'a.svg']], tokenSet: 'new')
		);
		$this->assertSame(
			expected: ['tokenSet' => 'new', 'logoLarge' => null, 'logoSmall' => null],
			actual: $records->withLogos(stored: null, tokenSet: 'new')
		);
	}//end testWithLogosKeepsTheStoredLogos()

	/**
	 * No section leaves the brands alone.
	 *
	 * @return void
	 */
	public function testAnAbsentSectionAppliesNothing(): void {
		$this->assertSame(
			expected: ['errors' => [], 'value' => null],
			actual: $this->records()->validateBundle(section: null, setExists: fn (string $id): bool => true)
		);
	}//end testAnAbsentSectionAppliesNothing()

	/**
	 * A section that is not an object is refused; an empty object (how an empty map is exported) is fine.
	 *
	 * @return void
	 */
	public function testASectionMustBeAnObject(): void {
		$records = $this->records();

		$this->assertSame(
			expected: ['errors' => ['"appBrands" must be an object keyed by app id.'], 'value' => null],
			actual: $records->validateBundle(section: 'files', setExists: fn (string $id): bool => true)
		);
		$this->assertSame(
			expected: ['errors' => [], 'value' => []],
			actual: $records->validateBundle(section: new stdClass(), setExists: fn (string $id): bool => true)
		);
	}//end testASectionMustBeAnObject()

	/**
	 * A valid section becomes the app to set map; logos in it are never applied.
	 *
	 * @return void
	 */
	public function testAValidSectionBecomesTheAppToSetMap(): void {
		$section = ['files' => ['tokenSet' => 'zuiddrecht', 'logoLarge' => ['url' => 'x']], 'deck' => ['tokenSet' => 'nextcloud']];

		$this->assertSame(
			expected: ['errors' => [], 'value' => ['files' => 'zuiddrecht', 'deck' => 'nextcloud']],
			actual: $this->records()->validateBundle(section: $section, setExists: fn (string $id): bool => true)
		);
	}//end testAValidSectionBecomesTheAppToSetMap()

	/**
	 * The first app that names no available set refuses the whole section.
	 *
	 * @return void
	 */
	public function testASectionNamingAnUnavailableSetIsRefused(): void {
		$section = ['files' => ['tokenSet' => 'zuiddrecht'], 'deck' => ['tokenSet' => 'gone'], 'mail' => ['tokenSet' => 'also-gone']];

		$this->assertSame(
			expected: ['errors' => ['"appBrands.deck" names no available token set.'], 'value' => null],
			actual: $this->records()->validateBundle(section: $section, setExists: fn (string $id): bool => $id === 'zuiddrecht')
		);
		$this->assertSame(
			expected: ['errors' => ['"appBrands.files" names no available token set.'], 'value' => null],
			actual: $this->records()->validateBundle(section: ['files' => 'zuiddrecht'], setExists: fn (string $id): bool => true),
			message: 'a brand that is not an array names no set'
		);
	}//end testASectionNamingAnUnavailableSetIsRefused()
}//end class
