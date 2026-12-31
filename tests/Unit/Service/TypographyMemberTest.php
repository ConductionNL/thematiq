<?php

/**
 * Unit tests for TypographyMember, one entry of a typography group with its token path, key and value.
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V.
 */

declare(strict_types=1);

namespace OCA\Thematiq\Tests\Unit\Service;

use OCA\Thematiq\Service\TypographyMember;
use PHPUnit\Framework\TestCase;

/**
 * A member keeps its path, key and value as given, whatever the value's type, and cannot be changed.
 */
class TypographyMemberTest extends TestCase {

	/**
	 * The path, key and a string value are exposed as given.
	 *
	 * @return void
	 */
	public function testKeepsThePathKeyAndValue(): void {
		$member = new TypographyMember(path: 'typography.heading.1', key: 'font-size', value: '2rem');

		$this->assertSame(expected: 'typography.heading.1', actual: $member->path);
		$this->assertSame(expected: 'font-size', actual: $member->key);
		$this->assertSame(expected: '2rem', actual: $member->value);
	}//end testKeepsThePathKeyAndValue()

	/**
	 * A value that is not a string, such as a number or a nested token, is kept with its own type.
	 *
	 * @return void
	 */
	public function testKeepsAValueOfAnyType(): void {
		$this->assertSame(expected: 700, actual: (new TypographyMember(path: 'p', key: 'font-weight', value: 700))->value);
		$this->assertSame(
			expected: ['value' => '1.5'],
			actual: (new TypographyMember(path: 'p', key: 'line-height', value: ['value' => '1.5']))->value
		);
		$this->assertNull(actual: (new TypographyMember(path: 'p', key: 'letter-spacing', value: null))->value);
	}//end testKeepsAValueOfAnyType()

	/**
	 * A member cannot be changed after it is made.
	 *
	 * @return void
	 */
	public function testTheValueCannotBeChangedAfterwards(): void {
		$member = new TypographyMember(path: 'p', key: 'font-size', value: '1rem');

		$this->expectException(exception: \Error::class);
		$member->value = '2rem';
	}//end testTheValueCannotBeChangedAfterwards()
}//end class
