<?php

/**
 * Unit tests for CustomTokenSetEntryFields, the descriptive and optional
 * fields of a custom token set's manifest entry.
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V.
 *
 * @spec openspec/specs/custom-token-sets/spec.md
 */

declare(strict_types=1);

namespace OCA\Thematiq\Tests\Unit\Service;

use OCA\Thematiq\Service\CustomTokenSetEntryFields;
use PHPUnit\Framework\TestCase;

/**
 * A given description wins, an empty one names the set, and only the optional
 * fields the caller filled in reach the entry.
 */
class CustomTokenSetEntryFieldsTest extends TestCase {

	/**
	 * Optional fields with nothing filled in.
	 *
	 * @param array<string, mixed> $override Fields to replace.
	 *
	 * @return array<string, mixed>
	 */
	private function optional(array $override=[]): array {
		return array_merge(
			['version' => null, 'importWarnings' => [], 'designSystem' => null, 'origin' => null],
			$override
		);
	}//end optional()

	/**
	 * A given description is kept as written.
	 *
	 * @return void
	 */
	public function testDescribeKeepsAGivenDescription(): void {
		$fields = new CustomTokenSetEntryFields();

		$this->assertSame(expected: 'Our house style', actual: $fields->describe(description: 'Our house style', displayName: 'House'));
	}//end testDescribeKeepsAGivenDescription()

	/**
	 * An empty description names the set.
	 *
	 * @return void
	 */
	public function testDescribeNamesTheSetWhenEmpty(): void {
		$fields = new CustomTokenSetEntryFields();

		$this->assertSame(expected: 'Custom token set: House', actual: $fields->describe(description: '', displayName: 'House'));
	}//end testDescribeNamesTheSetWhenEmpty()

	/**
	 * With nothing optional given, the entry comes back unchanged.
	 *
	 * @return void
	 */
	public function testNothingOptionalLeavesTheEntryUnchanged(): void {
		$fields = new CustomTokenSetEntryFields();
		$entry  = ['id' => 'house'];

		$this->assertSame(expected: $entry, actual: $fields->withOptionalFields(entry: $entry, optional: $this->optional()));
	}//end testNothingOptionalLeavesTheEntryUnchanged()

	/**
	 * Every optional field that is filled in lands under its manifest key.
	 *
	 * @return void
	 */
	public function testFilledFieldsLandUnderTheirManifestKeys(): void {
		$fields = new CustomTokenSetEntryFields();

		$entry = $fields->withOptionalFields(
			entry: ['id' => 'house'],
			optional: $this->optional(
				override: [
					'version'        => '1.2.0',
					'importWarnings' => ['unknown token'],
					'designSystem'   => 'nextcloud',
					'origin'         => 'upload',
				]
			)
		);

		$this->assertSame(
			expected: [
				'id'             => 'house',
				'version'        => '1.2.0',
				'importWarnings' => ['unknown token'],
				'design_system'  => 'nextcloud',
				'origin'         => 'upload',
			],
			actual: $entry
		);
	}//end testFilledFieldsLandUnderTheirManifestKeys()

	/**
	 * An empty-text design system is left out, so it still resolves downstream.
	 *
	 * @return void
	 */
	public function testEmptyDesignSystemIsLeftOut(): void {
		$fields = new CustomTokenSetEntryFields();

		$entry = $fields->withOptionalFields(entry: [], optional: $this->optional(override: ['designSystem' => '']));

		$this->assertArrayNotHasKey(key: 'design_system', array: $entry);
	}//end testEmptyDesignSystemIsLeftOut()

	/**
	 * A set of fields never overwrites unrelated keys already on the entry.
	 *
	 * @return void
	 */
	public function testExistingEntryKeysSurvive(): void {
		$fields = new CustomTokenSetEntryFields();

		$entry = $fields->withOptionalFields(
			entry: ['id' => 'house', 'name' => 'House'],
			optional: $this->optional(override: ['origin' => 'saved'])
		);

		$this->assertSame(expected: 'House', actual: $entry['name']);
		$this->assertSame(expected: 'saved', actual: $entry['origin']);
	}//end testExistingEntryKeysSurvive()
}//end class
