<?php

/**
 * Unit tests for CustomTokenSetEntryFields, the description and the optional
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
 * A set is listed with its own description or one naming it, and only the optional fields a caller gave reach the entry.
 */
class CustomTokenSetEntryFieldsTest extends TestCase {

	/**
	 * Optional fields a caller left out.
	 *
	 * @param array<string, mixed> $given The fields the test sets.
	 *
	 * @return array<string, mixed>
	 */
	private function optional(array $given=[]): array {
		return array_merge(
			['version' => null, 'importWarnings' => [], 'designSystem' => null, 'origin' => null],
			$given
		);
	}//end optional()

	/**
	 * A given description is kept as it is.
	 *
	 * @return void
	 */
	public function testAGivenDescriptionIsKept(): void {
		$text = (new CustomTokenSetEntryFields())->describe(description: 'Our house style', displayName: 'Acme');

		$this->assertSame(expected: 'Our house style', actual: $text);
	}//end testAGivenDescriptionIsKept()

	/**
	 * An empty description becomes one that names the set.
	 *
	 * @return void
	 */
	public function testAnEmptyDescriptionNamesTheSet(): void {
		$text = (new CustomTokenSetEntryFields())->describe(description: '', displayName: 'Acme');

		$this->assertSame(expected: 'Custom token set: Acme', actual: $text);
	}//end testAnEmptyDescriptionNamesTheSet()

	/**
	 * With no optional field given the entry comes back unchanged.
	 *
	 * @return void
	 */
	public function testNoOptionalFieldLeavesTheEntryUnchanged(): void {
		$entry = ['id' => 'acme', 'name' => 'Acme'];

		$result = (new CustomTokenSetEntryFields())->withOptionalFields(entry: $entry, optional: $this->optional(given: []));

		$this->assertSame(expected: $entry, actual: $result);
	}//end testNoOptionalFieldLeavesTheEntryUnchanged()

	/**
	 * Every optional field that is given lands in the entry, the design system under `design_system`.
	 *
	 * @return void
	 */
	public function testEveryGivenOptionalFieldReachesTheEntry(): void {
		$result = (new CustomTokenSetEntryFields())->withOptionalFields(
			entry: ['id' => 'acme'],
			optional: $this->optional(
				given: [
					'version'        => '1.2.0',
					'importWarnings' => ['unknown token --x'],
					'designSystem'   => 'default',
					'origin'         => 'upload',
				]
			)
		);

		$this->assertSame(
			expected: [
				'id'             => 'acme',
				'version'        => '1.2.0',
				'importWarnings' => ['unknown token --x'],
				'design_system'  => 'default',
				'origin'         => 'upload',
			],
			actual: $result
		);
	}//end testEveryGivenOptionalFieldReachesTheEntry()

	/**
	 * An empty design system is left out, so it still resolves to the default downstream.
	 *
	 * @return void
	 */
	public function testAnEmptyDesignSystemIsLeftOut(): void {
		$result = (new CustomTokenSetEntryFields())->withOptionalFields(
			entry: ['id' => 'acme'],
			optional: $this->optional(given: ['designSystem' => ''])
		);

		$this->assertArrayNotHasKey(key: 'design_system', array: $result);
	}//end testAnEmptyDesignSystemIsLeftOut()
}//end class
