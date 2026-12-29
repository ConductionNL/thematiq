<?php

/**
 * The descriptive and optional fields of a custom token set's manifest entry.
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
 * Describe and withOptionalFields over plain arrays.
 */
#[CoversClass(CustomTokenSetEntryFields::class)]
class CustomTokenSetEntryFieldsTest extends TestCase {

	/**
	 * The class under test.
	 *
	 * @var CustomTokenSetEntryFields
	 */
	private CustomTokenSetEntryFields $fields;

	/**
	 * Build the class under test.
	 *
	 * @return void
	 */
	protected function setUp(): void {
		$this->fields = new CustomTokenSetEntryFields();
	}//end setUp()

	/**
	 * A given description is kept as it is.
	 *
	 * @return void
	 */
	public function testDescribeKeepsAGivenDescription(): void {
		$this->assertSame(
			'Our house style',
			$this->fields->describe(description: 'Our house style', displayName: 'Acme')
		);
	}//end testDescribeKeepsAGivenDescription()

	/**
	 * An empty description names the set.
	 *
	 * @return void
	 */
	public function testDescribeNamesTheSetWhenTheDescriptionIsEmpty(): void {
		$this->assertSame(
			'Custom token set: Acme',
			$this->fields->describe(description: '', displayName: 'Acme')
		);
	}//end testDescribeNamesTheSetWhenTheDescriptionIsEmpty()

	/**
	 * Fields the caller left out add nothing to the entry.
	 *
	 * @return void
	 */
	public function testNoOptionalFieldsLeavesTheEntryUntouched(): void {
		$entry  = ['id' => 'acme'];
		$result = $this->fields->withOptionalFields(
			entry: $entry,
			optional: ['version' => null, 'importWarnings' => [], 'designSystem' => null, 'origin' => null]
		);

		$this->assertSame($entry, $result);
	}//end testNoOptionalFieldsLeavesTheEntryUntouched()

	/**
	 * An empty design system text is left out too, so it still resolves to nldesign downstream.
	 *
	 * @return void
	 */
	public function testAnEmptyDesignSystemIsLeftOut(): void {
		$result = $this->fields->withOptionalFields(
			entry: ['id' => 'acme'],
			optional: ['version' => null, 'importWarnings' => [], 'designSystem' => '', 'origin' => null]
		);

		$this->assertArrayNotHasKey('design_system', $result);
	}//end testAnEmptyDesignSystemIsLeftOut()

	/**
	 * Every given optional field lands on the entry under its manifest key.
	 *
	 * @return void
	 */
	public function testEveryGivenOptionalFieldIsAdded(): void {
		$result = $this->fields->withOptionalFields(
			entry: ['id' => 'acme'],
			optional: [
				'version'        => '1.2.0',
				'importWarnings' => ['unknown token'],
				'designSystem'   => 'lasuite',
				'origin'         => 'upload',
			]
		);

		$this->assertSame(
			[
				'id'             => 'acme',
				'version'        => '1.2.0',
				'importWarnings' => ['unknown token'],
				'design_system'  => 'lasuite',
				'origin'         => 'upload',
			],
			$result
		);
	}//end testEveryGivenOptionalFieldIsAdded()

	/**
	 * A given field replaces the entry's own value of the same key.
	 *
	 * @return void
	 */
	public function testAGivenFieldReplacesTheEntrysOwnValue(): void {
		$result = $this->fields->withOptionalFields(
			entry: ['id' => 'acme', 'version' => '1.0.0'],
			optional: ['version' => '2.0.0', 'importWarnings' => [], 'designSystem' => null, 'origin' => null]
		);

		$this->assertSame('2.0.0', $result['version']);
	}//end testAGivenFieldReplacesTheEntrysOwnValue()
}//end class
