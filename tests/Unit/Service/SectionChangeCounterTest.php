<?php

/**
 * SectionChangeCounter: a section's count compares values by content.
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V.
 *
 * @spec openspec/specs/config-portability/spec.md#requirement-the-panel-previews-an-upload-before-it-applies
 */

declare(strict_types=1);

namespace OCA\Thematiq\Tests\Unit\Service;

use OCA\Thematiq\Service\SectionChangeCounter;
use PHPUnit\Framework\Attributes\CoversClass;
use PHPUnit\Framework\TestCase;

/**
 * Added, changed and removed keys are counted; a section that stays the same is no change.
 */
#[CoversClass(SectionChangeCounter::class)]
final class SectionChangeCounterTest extends TestCase {

	/**
	 * Keys on one side only are added or removed; a differing value is changed.
	 *
	 * @return void
	 */
	public function testItCountsAddedChangedAndRemovedKeys(): void {
		$result = (new SectionChangeCounter())->counted(section: 'tokens', before: ['a' => 1, 'b' => 2, 'c' => 3], after: ['a' => 1, 'b' => 9, 'd' => 4]);

		$this->assertSame(expected: ['section' => 'tokens', 'added' => 1, 'changed' => 1, 'removed' => 1], actual: $result);
	}//end testItCountsAddedChangedAndRemovedKeys()

	/**
	 * An own-sets section never removes, so a key missing from the bundle is left alone.
	 *
	 * @return void
	 */
	public function testItSkipsRemovalsWhenTheSectionNeverRemoves(): void {
		$result = (new SectionChangeCounter())->counted(section: 'sets', before: ['a' => 1, 'b' => 2], after: ['a' => 1], removes: false);

		$this->assertNull(actual: $result);
	}//end testItSkipsRemovalsWhenTheSectionNeverRemoves()

	/**
	 * Nested values in another key order are the same value.
	 *
	 * @return void
	 */
	public function testNestedKeyOrderIsNoChange(): void {
		$counter = new SectionChangeCounter();

		$this->assertNull(actual: $counter->counted(section: 's', before: ['x' => ['p' => 1, 'q' => 2]], after: ['x' => ['q' => 2, 'p' => 1]]));
		$this->assertSame(
			expected: ['section' => 's', 'added' => 0, 'changed' => 1, 'removed' => 0],
			actual: $counter->counted(section: 's', before: ['x' => ['p' => 1]], after: ['x' => ['p' => 2]])
		);
	}//end testNestedKeyOrderIsNoChange()

	/**
	 * A section the bundle does not carry is left alone; a carried one is counted.
	 *
	 * @return void
	 */
	public function testAnAbsentSectionIsLeftAlone(): void {
		$counter = new SectionChangeCounter();

		$this->assertNull(actual: $counter->countedIfPresent(section: 's', before: ['a' => 1], after: null));
		$this->assertSame(
			expected: ['section' => 's', 'added' => 0, 'changed' => 0, 'removed' => 1],
			actual: $counter->countedIfPresent(section: 's', before: ['a' => 1], after: [])
		);
	}//end testAnAbsentSectionIsLeftAlone()
}//end class
