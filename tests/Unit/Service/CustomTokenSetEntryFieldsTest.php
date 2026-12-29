<?php

/**
 * The descriptive and optional fields of a custom token set's manifest entry.
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V.
 *
 * No Nextcloud runtime required: the class holds no state and touches no storage.
 *
 * @spec openspec/specs/custom-token-sets/spec.md
 */

declare(strict_types=1);

namespace OCA\Thematiq\Tests\Unit\Service;

use OCA\Thematiq\Service\CustomTokenSetEntryFields;
use PHPUnit\Framework\Attributes\CoversClass;
use PHPUnit\Framework\TestCase;

/**
 * A set is listed with its own description or one naming it, and an entry only
 * carries the optional fields the caller filled.
 */
#[CoversClass(CustomTokenSetEntryFields::class)]
class CustomTokenSetEntryFieldsTest extends TestCase {

	/**
	 * An optional set with nothing filled.
	 *
	 * @param array<string, mixed> $filled The fields to fill.
	 *
	 * @return array<string, mixed>
	 */
	private static function optional(array $filled=[]): array {
		return ($filled + ['version' => null, 'importWarnings' => [], 'designSystem' => null, 'origin' => null]);
	}//end optional()

	/**
	 * An empty description is replaced by one that names the set; a given one is kept.
	 *
	 * @return void
	 */
	public function testDescribeNamesTheSetOnlyWhenNoDescriptionIsGiven(): void {
		$fields = new CustomTokenSetEntryFields();

		$this->assertSame('Custom token set: Acme', $fields->describe(description: '', displayName: 'Acme'));
		$this->assertSame('Our house style', $fields->describe(description: 'Our house style', displayName: 'Acme'));
	}//end testDescribeNamesTheSetOnlyWhenNoDescriptionIsGiven()

	/**
	 * With no optional field filled the entry comes back as it went in.
	 *
	 * @return void
	 */
	public function testAnEntryWithNothingOptionalIsUnchanged(): void {
		$entry = ['id' => 'acme', 'name' => 'Acme'];

		$this->assertSame($entry, (new CustomTokenSetEntryFields())->withOptionalFields(entry: $entry, optional: self::optional()));
	}//end testAnEntryWithNothingOptionalIsUnchanged()

	/**
	 * Every filled optional field lands on the entry, the design system under `design_system`.
	 *
	 * @return void
	 */
	public function testEveryFilledOptionalFieldIsAddedToTheEntry(): void {
		$entry  = ['id' => 'acme'];
		$result = (new CustomTokenSetEntryFields())->withOptionalFields(
			entry: $entry,
			optional: self::optional(
				[
					'version'        => '1.2.0',
					'importWarnings' => ['unknown token --x'],
					'designSystem'   => 'nextcloud',
					'origin'         => 'upload',
				]
			)
		);

		$this->assertSame(
			[
				'id'             => 'acme',
				'version'        => '1.2.0',
				'importWarnings' => ['unknown token --x'],
				'design_system'  => 'nextcloud',
				'origin'         => 'upload',
			],
			$result
		);
	}//end testEveryFilledOptionalFieldIsAddedToTheEntry()

	/**
	 * An empty design system text counts as unset, so it never overrides the downstream default.
	 *
	 * @return void
	 */
	public function testAnEmptyDesignSystemIsLeftOut(): void {
		$fields = new CustomTokenSetEntryFields();

		$empty = $fields->withOptionalFields(entry: ['id' => 'acme'], optional: self::optional(['designSystem' => '']));
		$this->assertArrayNotHasKey('design_system', $empty);

		$unset = $fields->withOptionalFields(entry: ['id' => 'acme'], optional: self::optional(['designSystem' => null]));
		$this->assertArrayNotHasKey('design_system', $unset);
	}//end testAnEmptyDesignSystemIsLeftOut()

	/**
	 * A field the caller filled replaces the one already on the entry; one it left out does not.
	 *
	 * @return void
	 */
	public function testAFilledFieldReplacesTheEntryValueAndAnUnfilledOneKeepsIt(): void {
		$entry  = ['id' => 'acme', 'version' => '1.0.0', 'origin' => 'builder'];
		$result = (new CustomTokenSetEntryFields())->withOptionalFields(entry: $entry, optional: self::optional(['version' => '2.0.0']));

		$this->assertSame('2.0.0', $result['version']);
		$this->assertSame('builder', $result['origin']);
	}//end testAFilledFieldReplacesTheEntryValueAndAnUnfilledOneKeepsIt()
}//end class
