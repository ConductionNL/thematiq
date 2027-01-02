<?php

/**
 * Unit tests for the app menu value rules.
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V.
 */

declare(strict_types=1);

namespace OCA\Thematiq\Tests\Unit\Service;

use OCA\Thematiq\Service\AppMenuSettings;
use OCA\Thematiq\Service\AppMenuValueRules;
use PHPUnit\Framework\TestCase;

/**
 * A menu setting is accepted only in the shape its key allows; anything else is null.
 */
class AppMenuValueRulesTest extends TestCase {

	/**
	 * A choice key takes only one of its listed strings.
	 *
	 * @return void
	 */
	public function testChoices(): void {
		$rules = new AppMenuValueRules(null);
		self::assertSame('classic', $rules->check('style', 'classic'));
		self::assertNull($rules->check('style', 'fancy'));
		self::assertNull($rules->check('style', 5));
	}//end testChoices()

	/**
	 * A number key takes an integer inside its range, also as a string.
	 *
	 * @return void
	 */
	public function testRanges(): void {
		$rules = new AppMenuValueRules(null);
		self::assertSame(3, $rules->check('columns', '3'));
		self::assertSame(2, $rules->check('columns', 2));
		self::assertSame(5, $rules->check('columns', 5));
		self::assertNull($rules->check('columns', 1));
		self::assertNull($rules->check('columns', 6));
		self::assertNull($rules->check('rows', 'many'));
		self::assertNull($rules->check('rows', 2.5));
	}//end testRanges()

	/**
	 * A switch takes the usual true and false spellings only.
	 *
	 * @return void
	 */
	public function testSwitches(): void {
		$rules = new AppMenuValueRules(null);
		foreach ([true, 'true', '1', 1] as $on) {
			self::assertTrue($rules->check('tiles', $on));
		}
		foreach ([false, 'false', '0', 0] as $off) {
			self::assertFalse($rules->check('tiles', $off));
		}
		self::assertNull($rules->check('tiles', 'yes'));
		self::assertNull($rules->check('tiles', null));
	}//end testSwitches()

	/**
	 * A list key needs an array and keeps only known app keys.
	 *
	 * @return void
	 */
	public function testListsKeepKnownKeysOnly(): void {
		$rules = new AppMenuValueRules(['files', 'mail']);
		self::assertNull($rules->check('order', 'files'));
		self::assertSame(['files', 'mail'], $rules->check('order', ['files', 'unknown', 'mail']));
		self::assertSame(['x', 'files'], (new AppMenuValueRules(null))->check('order', ['x', 'files']));
	}//end testListsKeepKnownKeysOnly()

	/**
	 * The pinned list is cut to the maximum.
	 *
	 * @return void
	 */
	public function testPinnedIsCapped(): void {
		$keys = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'];
		$result = (new AppMenuValueRules(null))->check('pinned', $keys);
		self::assertCount(AppMenuSettings::MAX_PINNED, $result);
		self::assertSame(['a', 'b', 'c', 'd', 'e', 'f'], $result);
	}//end testPinnedIsCapped()

	/**
	 * The external apps list is cleaned by the external app rules.
	 *
	 * @return void
	 */
	public function testExternalAppsGoThroughTheirCleaner(): void {
		$rules = new AppMenuValueRules(null);
		self::assertSame([], $rules->check('externalApps', []));
		self::assertNull($rules->check('externalApps', 'text'));
		self::assertNull($rules->check('externalApps', ['a' => 1]));
	}//end testExternalAppsGoThroughTheirCleaner()
}//end class
