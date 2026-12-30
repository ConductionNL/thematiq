<?php

/**
 * Tests for the limit of AppMenuAppIcons.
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
 */

declare(strict_types=1);

namespace OCA\Thematiq\Tests\Unit\Service;

use OCA\Thematiq\Service\AppMenuAppIcons;
use PHPUnit\Framework\Attributes\CoversClass;
use PHPUnit\Framework\TestCase;

/**
 * At most MAX app icons are kept.
 */
#[CoversClass(AppMenuAppIcons::class)]
final class AppMenuAppIconsLimitTest extends TestCase {

	/**
	 * Icons past MAX are dropped, the first MAX kept in order.
	 *
	 * @return void
	 */
	public function testIconsPastTheLimitAreDropped(): void {
		$value = [];
		for ($i = 0; $i <= AppMenuAppIcons::MAX; $i++) {
			$value['app' . $i] = ['path' => 'M0 0L1 1Z'];
		}

		$icons = AppMenuAppIcons::clean(value: $value);
		$this->assertCount(expectedCount: AppMenuAppIcons::MAX, haystack: $icons);
		$this->assertArrayHasKey(key: 'app' . (AppMenuAppIcons::MAX - 1), array: $icons);
		$this->assertArrayNotHasKey(key: 'app' . AppMenuAppIcons::MAX, array: $icons);
	}//end testIconsPastTheLimitAreDropped()

	/**
	 * A value that is not a list of icons keeps nothing.
	 *
	 * @return void
	 */
	public function testAValueThatIsNotAnArrayKeepsNothing(): void {
		$this->assertSame(expected: [], actual: AppMenuAppIcons::clean(value: 'M0 0L1 1Z'));
		$this->assertSame(expected: [], actual: AppMenuAppIcons::clean(value: null));
	}//end testAValueThatIsNotAnArrayKeepsNothing()

	/**
	 * A row that is not an icon, an id that is not an app key and a row without a path are dropped; a valid icon stays.
	 *
	 * @return void
	 */
	public function testInvalidRowsAreDroppedAndValidOnesKept(): void {
		$icons = AppMenuAppIcons::clean(
			value: [
				'files' => ['path' => 'M0 0L1 1Z'],
				'Bad Id' => ['path' => 'M0 0L1 1Z'],
				'notarray' => 'M0 0L1 1Z',
				'nopath' => ['stroke' => 2],
			]
		);

		$this->assertSame(expected: ['files'], actual: array_keys($icons));
		$this->assertSame(expected: 'M0 0L1 1Z', actual: $icons['files']['path']);
	}//end testInvalidRowsAreDroppedAndValidOnesKept()
}//end class
