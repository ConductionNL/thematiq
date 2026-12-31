<?php

/**
 * Unit tests for LoginParts.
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
 * @spec openspec/specs/workplace-layout/spec.md#requirement-the-login-card-may-list-the-parts-of-the-workplace
 */

declare(strict_types=1);

namespace OCA\Thematiq\Tests\Unit\Service;

use OCA\Thematiq\Service\LoginParts;
use PHPUnit\Framework\TestCase;

/**
 * The parts of the workplace under the login card.
 */
class LoginPartsTest extends TestCase {

	/**
	 * A source without parts gives null, so an override without them keeps the set's.
	 *
	 * @return void
	 */
	public function testNoPartsIsNull(): void {
		$this->assertNull(actual: LoginParts::fromSource(source: ['title' => 'x'], language: 'nl'));
		$this->assertNull(actual: LoginParts::fromSource(source: ['parts' => ['a' => 1]], language: 'nl'));
	}//end testNoPartsIsNull()

	/**
	 * A part keeps its label in the page's language and a path icon; anything else is left out.
	 * @spec openspec/specs/workplace-layout/spec.md#scenario-an-icon-that-is-not-a-path
	 *
	 * @return void
	 */
	public function testOnlyAPathAndALabelInTheLanguagePass(): void {
		$parts = LoginParts::fromSource(
			source: ['parts' => [
				['label' => ['nl' => 'Bestanden', 'en' => 'Files'], 'icon' => 'M10,4H4V20H20V6H12L10,4Z'],
				['label' => ['en' => 'Only English'], 'icon' => 'M0,0H24'],
				['label' => 'Kapot', 'icon' => '"/><script>alert(1)</script>'],
				['label' => 'Geen icoon'],
				'just a string',
			]],
			language: 'nl'
		);

		$this->assertSame(expected: [['label' => 'Bestanden', 'icon' => 'M10,4H4V20H20V6H12L10,4Z']], actual: $parts);
	}//end testOnlyAPathAndALabelInTheLanguagePass()

	/**
	 * No more than eight parts are drawn.
	 *
	 * @return void
	 */
	public function testAtMostEightParts(): void {
		$many = array_fill(0, 12, ['label' => 'Deel', 'icon' => 'M0,0H24V24H0Z']);

		$this->assertCount(expectedCount: LoginParts::MAX_PARTS, haystack: LoginParts::fromSource(source: ['parts' => $many], language: 'nl'));
	}//end testAtMostEightParts()

	/**
	 * A path is commands and numbers; markup or a url is not.
	 *
	 * @return void
	 */
	public function testIsPath(): void {
		$this->assertTrue(condition: LoginParts::isPath(value: 'M19,5V7H15V5H19M9,5V11H5V5H9Z'));
		$this->assertTrue(condition: LoginParts::isPath(value: 'm1.5 2 l-3 0z'));
		$this->assertFalse(condition: LoginParts::isPath(value: 'url(javascript:alert(1))'));
		$this->assertFalse(condition: LoginParts::isPath(value: ''));
		$this->assertFalse(condition: LoginParts::isPath(value: 12));
		$this->assertFalse(condition: LoginParts::isPath(value: 'M' . str_repeat('1', LoginParts::MAX_PATH_LENGTH)));
	}//end testIsPath()
}//end class
