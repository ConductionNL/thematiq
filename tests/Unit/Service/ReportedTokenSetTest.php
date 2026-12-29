<?php

/**
 * Tests for ReportedTokenSet.
 *
 * @category Test
 * @package  OCA\Thematiq\Tests\Unit\Service
 *
 * @author    Conduction Development Team <info@conduction.nl>
 * @copyright 2026 Conduction B.V.
 * @license   EUPL-1.2 https://joinup.ec.europa.eu/collection/eupl/eupl-text-eupl-12
 *
 * SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>
 * SPDX-License-Identifier: EUPL-1.2
 *
 * @link https://conduction.nl
 *
 * @spec openspec/specs/compliance-evidence/spec.md
 */

declare(strict_types=1);

namespace OCA\Thematiq\Tests\Unit\Service;

use OCA\Thematiq\Service\ReportedTokenSet;
use PHPUnit\Framework\TestCase;

/**
 * The reported set names its design system and its identity, with the documented fallbacks.
 */
class ReportedTokenSetTest extends TestCase {

	/**
	 * A manifest entry that names a design system reports that one.
	 *
	 * @return void
	 */
	public function testDesignSystemIsTheOneTheEntryNames(): void {
		$set = new ReportedTokenSet(id: 'vng', meta: ['design_system' => 'lasuite']);

		$this->assertSame(expected: 'lasuite', actual: $set->designSystem());

	}//end testDesignSystemIsTheOneTheEntryNames()

	/**
	 * An entry that names no design system reports `nldesign`.
	 *
	 * @return void
	 */
	public function testDesignSystemFallsBackToNldesign(): void {
		$set = new ReportedTokenSet(id: 'vng', meta: []);

		$this->assertSame(expected: 'nldesign', actual: $set->designSystem());

	}//end testDesignSystemFallsBackToNldesign()

	/**
	 * A full entry gives its own name and version.
	 *
	 * @return void
	 */
	public function testIdentityUsesTheEntrysNameAndVersion(): void {
		$set = new ReportedTokenSet(id: 'vng', meta: ['name' => 'VNG', 'version' => '1.4.0']);

		$this->assertSame(expected: ['id' => 'vng', 'name' => 'VNG', 'version' => '1.4.0'], actual: $set->identity());

	}//end testIdentityUsesTheEntrysNameAndVersion()

	/**
	 * A missing name is the id and a missing version is `unversioned`.
	 *
	 * @return void
	 */
	public function testIdentityFallsBackToIdAndUnversioned(): void {
		$set = new ReportedTokenSet(id: 'custom-1', meta: []);

		$this->assertSame(expected: ['id' => 'custom-1', 'name' => 'custom-1', 'version' => 'unversioned'], actual: $set->identity());

	}//end testIdentityFallsBackToIdAndUnversioned()
}//end class
