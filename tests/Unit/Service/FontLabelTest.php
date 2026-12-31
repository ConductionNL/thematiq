<?php

/**
 * Unit tests for FontLabel, the display name and role an administrator gives an uploaded font.
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V.
 *
 * @spec openspec/specs/custom-fonts/spec.md
 */

declare(strict_types=1);

namespace OCA\Thematiq\Tests\Unit\Service;

use OCA\Thematiq\Service\FontLabel;
use PHPUnit\Framework\TestCase;

/**
 * A label keeps the name and role it was given, and neither changes afterwards.
 */
class FontLabelTest extends TestCase {

	/**
	 * The name and role are exposed as given, each in its own property.
	 *
	 * @return void
	 */
	public function testKeepsTheNameAndRoleAsGiven(): void {
		$label = new FontLabel(name: 'Fira Sans', role: 'heading');

		$this->assertSame(expected: 'Fira Sans', actual: $label->name);
		$this->assertSame(expected: 'heading', actual: $label->role);
	}//end testKeepsTheNameAndRoleAsGiven()

	/**
	 * An empty name is kept as empty: the controller, not the label, decides what an empty name means.
	 *
	 * @return void
	 */
	public function testAnEmptyNameIsKeptAsIs(): void {
		$label = new FontLabel(name: '', role: 'body');

		$this->assertSame(expected: '', actual: $label->name);
		$this->assertSame(expected: 'body', actual: $label->role);
	}//end testAnEmptyNameIsKeptAsIs()

	/**
	 * A label cannot be changed after it is made.
	 *
	 * @return void
	 */
	public function testTheRoleCannotBeChangedAfterwards(): void {
		$label = new FontLabel(name: 'Fira Sans', role: 'body');

		$this->expectException(exception: \Error::class);
		$label->role = 'heading';
	}//end testTheRoleCannotBeChangedAfterwards()
}//end class
