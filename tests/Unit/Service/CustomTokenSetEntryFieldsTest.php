<?php

/**
 * Unit tests for CustomTokenSetEntryFields.
 *
 * @category Test
 * @package  OCA\Thematiq\Tests\Unit\Service
 *
 * @author    Conduction Development Team <info@conduction.nl>
 * @copyright 2026 Conduction B.V.
 * @license   EUPL-1.2 https://joinup.ec.europa.eu/collection/eupl/eupl-text-eupl-12
 *
 * @link https://conduction.nl
 *
 * @spec openspec/specs/custom-token-sets/spec.md
 */

declare(strict_types=1);

namespace OCA\Thematiq\Tests\Unit\Service;

use OCA\Thematiq\Service\CustomTokenSetEntryFields;
use PHPUnit\Framework\Attributes\CoversClass;
use PHPUnit\Framework\TestCase;

/**
 * Tests for the optional and descriptive fields of a custom token set entry.
 */
#[CoversClass(CustomTokenSetEntryFields::class)]
class CustomTokenSetEntryFieldsTest extends TestCase {

	/**
	 * A given description is kept; an empty one names the set.
	 *
	 * @return void
	 */
	public function testDescribeKeepsAGivenDescriptionAndNamesTheSetOtherwise(): void {
		$fields = new CustomTokenSetEntryFields();

		self::assertSame(expected: 'Our house style', actual: $fields->describe(description: 'Our house style', displayName: 'Zuiddrecht'));
		self::assertSame(expected: 'Custom token set: Zuiddrecht', actual: $fields->describe(description: '', displayName: 'Zuiddrecht'));
	}//end testDescribeKeepsAGivenDescriptionAndNamesTheSetOtherwise()

	/**
	 * Every optional field that has a value lands on the entry.
	 *
	 * @return void
	 */
	public function testEveryFilledOptionalFieldIsAddedToTheEntry(): void {
		$fields = new CustomTokenSetEntryFields();

		$entry = $fields->withOptionalFields(
			entry: ['id' => 'custom-1'],
			optional: [
				'version'        => '1.2.0',
				'importWarnings' => ['unknown token --x'],
				'designSystem'   => 'lasuite',
				'origin'         => 'upload',
			],
		);

		self::assertSame(
			expected: [
				'id'             => 'custom-1',
				'version'        => '1.2.0',
				'importWarnings' => ['unknown token --x'],
				'design_system'  => 'lasuite',
				'origin'         => 'upload',
			],
			actual: $entry,
		);
	}//end testEveryFilledOptionalFieldIsAddedToTheEntry()

	/**
	 * Fields left out, null or empty never reach the entry, so the design system still resolves downstream.
	 *
	 * @return void
	 */
	public function testEmptyOptionalFieldsLeaveTheEntryUntouched(): void {
		$fields = new CustomTokenSetEntryFields();

		foreach ([null, ''] as $designSystem) {
			$entry = $fields->withOptionalFields(
				entry: ['id' => 'custom-1'],
				optional: [
					'version'        => null,
					'importWarnings' => [],
					'designSystem'   => $designSystem,
					'origin'         => null,
				],
			);

			self::assertSame(expected: ['id' => 'custom-1'], actual: $entry);
		}
	}//end testEmptyOptionalFieldsLeaveTheEntryUntouched()
}//end class
