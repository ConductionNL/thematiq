<?php

/**
 * Tests for CustomTokenSetEntryFields.
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V.
 *
 * @category  Tests
 * @package   OCA\Thematiq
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
 * A custom set is listed with a description and only the optional fields its caller gave.
 */
#[CoversClass(CustomTokenSetEntryFields::class)]
final class CustomTokenSetEntryFieldsTest extends TestCase {

	/**
	 * A given description is kept as it is.
	 *
	 * @return void
	 */
	public function testAGivenDescriptionIsKept(): void {
		$this->assertSame('Our house style', (new CustomTokenSetEntryFields())->describe(description: 'Our house style', displayName: 'House'));
	}//end testAGivenDescriptionIsKept()

	/**
	 * An empty description names the set.
	 *
	 * @return void
	 */
	public function testAnEmptyDescriptionNamesTheSet(): void {
		$this->assertSame('Custom token set: House', (new CustomTokenSetEntryFields())->describe(description: '', displayName: 'House'));
	}//end testAnEmptyDescriptionNamesTheSet()

	/**
	 * Optional fields the caller left out add nothing to the entry.
	 *
	 * @return void
	 */
	public function testLeftOutOptionalFieldsAddNothing(): void {
		$entry = ['id' => 'house'];
		$optional = ['version' => null, 'importWarnings' => [], 'designSystem' => null, 'origin' => null];

		$this->assertSame($entry, (new CustomTokenSetEntryFields())->withOptionalFields(entry: $entry, optional: $optional));
		$this->assertSame($entry, (new CustomTokenSetEntryFields())->withOptionalFields(entry: $entry, optional: ['designSystem' => ''] + $optional));
	}//end testLeftOutOptionalFieldsAddNothing()

	/**
	 * Every optional field the caller gave lands on the entry, the design system under its stored key.
	 *
	 * @return void
	 */
	public function testGivenOptionalFieldsAreAdded(): void {
		$optional = ['version' => '1.2.0', 'importWarnings' => ['unknown token'], 'designSystem' => 'lasuite', 'origin' => 'upload'];

		$this->assertSame(
			[
				'id'             => 'house',
				'version'        => '1.2.0',
				'importWarnings' => ['unknown token'],
				'design_system'  => 'lasuite',
				'origin'         => 'upload',
			],
			(new CustomTokenSetEntryFields())->withOptionalFields(entry: ['id' => 'house'], optional: $optional)
		);
	}//end testGivenOptionalFieldsAreAdded()
}//end class
