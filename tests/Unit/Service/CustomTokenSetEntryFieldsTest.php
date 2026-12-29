<?php

/**
 * Unit tests for the optional fields of a custom token set's manifest entry.
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V.
 *
 * @category  Test
 * @package   OCA\Thematiq\Tests\Unit\Service
 * @author    Conduction <info@conduction.nl>
 * @copyright 2026 Conduction B.V.
 * @license   EUPL-1.2 https://joinup.ec.europa.eu/collection/eupl/eupl-text-eupl-12
 * @link      https://github.com/ConductionNL/thematiq
 *
 * @spec openspec/specs/custom-token-sets/spec.md
 */

declare(strict_types=1);

namespace OCA\Thematiq\Tests\Unit\Service;

use OCA\Thematiq\Service\CustomTokenSetEntryFields;
use PHPUnit\Framework\Attributes\CoversClass;
use PHPUnit\Framework\TestCase;

/**
 * What a manifest entry gets from its description and its optional fields.
 */
#[CoversClass(CustomTokenSetEntryFields::class)]
class CustomTokenSetEntryFieldsTest extends TestCase {

	/**
	 * A given description is kept as it is.
	 *
	 * @return void
	 */
	public function testAGivenDescriptionIsKept(): void {
		$fields = new CustomTokenSetEntryFields();

		self::assertSame(expected: 'Our house style', actual: $fields->describe(description: 'Our house style', displayName: 'House'));
	}//end testAGivenDescriptionIsKept()

	/**
	 * An empty description names the set.
	 *
	 * @return void
	 */
	public function testAnEmptyDescriptionNamesTheSet(): void {
		$fields = new CustomTokenSetEntryFields();

		self::assertSame(expected: 'Custom token set: House', actual: $fields->describe(description: '', displayName: 'House'));
	}//end testAnEmptyDescriptionNamesTheSet()

	/**
	 * Optional fields the caller left out do not reach the entry.
	 *
	 * @return void
	 */
	public function testEmptyOptionalFieldsLeaveTheEntryUntouched(): void {
		$entry = ['id' => 'house', 'name' => 'House'];
		$optional = ['version' => null, 'importWarnings' => [], 'designSystem' => null, 'origin' => null];

		self::assertSame(expected: $entry, actual: (new CustomTokenSetEntryFields())->withOptionalFields(entry: $entry, optional: $optional));
		$blankDesignSystem = (new CustomTokenSetEntryFields())->withOptionalFields(entry: $entry, optional: ['designSystem' => ''] + $optional);
		self::assertSame(expected: $entry, actual: $blankDesignSystem);
	}//end testEmptyOptionalFieldsLeaveTheEntryUntouched()

	/**
	 * Every given optional field lands on the entry, the design system under its snake_case key.
	 *
	 * @return void
	 */
	public function testGivenOptionalFieldsLandOnTheEntry(): void {
		$entry = ['id' => 'house'];
		$optional = [
			'version'        => '1.2.0',
			'importWarnings' => ['unknown token --x'],
			'designSystem'   => 'lasuite',
			'origin'         => 'upload',
		];

		self::assertSame(
			expected: [
				'id'             => 'house',
				'version'        => '1.2.0',
				'importWarnings' => ['unknown token --x'],
				'design_system'  => 'lasuite',
				'origin'         => 'upload',
			],
			actual: (new CustomTokenSetEntryFields())->withOptionalFields(entry: $entry, optional: $optional)
		);
	}//end testGivenOptionalFieldsLandOnTheEntry()

	/**
	 * A given field replaces the entry's own value for that key.
	 *
	 * @return void
	 */
	public function testAGivenFieldReplacesTheEntryValue(): void {
		$result = (new CustomTokenSetEntryFields())->withOptionalFields(
			entry: ['version' => '0.1.0'],
			optional: ['version' => '2.0.0', 'importWarnings' => [], 'designSystem' => null, 'origin' => null]
		);

		self::assertSame(expected: '2.0.0', actual: $result['version']);
	}//end testAGivenFieldReplacesTheEntryValue()
}//end class
