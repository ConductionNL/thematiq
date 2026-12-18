<?php

/**
 * Unit tests for AuditArrayDiff.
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
 * @spec openspec/specs/per-group-theming/spec.md
 */

declare(strict_types=1);

namespace OCA\Thematiq\Tests\Unit\Service;

use OCA\Thematiq\Service\AuditArrayDiff;
use PHPUnit\Framework\Attributes\CoversClass;
use PHPUnit\Framework\TestCase;

/**
 * Tests for the audit array diff.
 */
#[CoversClass(AuditArrayDiff::class)]
class AuditArrayDiffTest extends TestCase {

	/**
	 * Two empty lists differ in nothing.
	 *
	 * @return void
	 */
	public function testEmptyListsHaveNoChanges(): void {
		$this->assertSame(expected: [], actual: (new AuditArrayDiff())->changed(old: [], new: []));
	}//end testEmptyListsHaveNoChanges()

	/**
	 * A list of non-group arrays is diffed by each item's JSON.
	 *
	 * @return void
	 */
	public function testNonScalarListItemsAreIdentifiedByJson(): void {
		$changed = (new AuditArrayDiff())->changed(
			old: [['a' => 1], 'kept'],
			new: ['kept', ['b' => 2]]
		);
		$this->assertSame(expected: ['{"a":1}', '{"b":2}'], actual: $changed);
	}//end testNonScalarListItemsAreIdentifiedByJson()

	/**
	 * A re-pointed group in a group list is reported by its group name.
	 *
	 * @return void
	 */
	public function testGroupListReportsRepointedGroup(): void {
		$changed = (new AuditArrayDiff())->changed(
			old: [['group' => 'noord', 'tokenSet' => 'a'], ['group' => 'zuid', 'tokenSet' => 'b']],
			new: [['group' => 'noord', 'tokenSet' => 'c'], ['group' => 'zuid', 'tokenSet' => 'b']]
		);
		$this->assertSame(expected: ['noord'], actual: $changed);
	}//end testGroupListReportsRepointedGroup()
}//end class
