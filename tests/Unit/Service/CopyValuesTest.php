<?php

/**
 * Unit tests for the copy value helper.
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V.
 */

declare(strict_types=1);

namespace OCA\Thematiq\Tests\Unit\Service;

use OCA\Thematiq\Service\CopyValues;
use PHPUnit\Framework\TestCase;

/**
 * Picks the right language string, refuses blank or long ones, and checks addresses.
 */
class CopyValuesTest extends TestCase {

	/**
	 * A language map yields the exact language, then the primary subtag.
	 *
	 * @return void
	 */
	public function testTextPicksTheLanguage(): void {
		$map = ['nl' => 'Hallo', 'en-GB' => 'Hello UK'];
		self::assertSame('Hello UK', CopyValues::text($map, 'en-GB'));
		self::assertSame('Hallo', CopyValues::text($map, 'nl_BE'));
		self::assertNull(CopyValues::text($map, 'fr'));
		self::assertSame('plain', CopyValues::text('plain', 'nl'));
		self::assertNull(CopyValues::text(5, 'nl'));
	}//end testTextPicksTheLanguage()

	/**
	 * A picked value is trimmed and must be non-empty and short enough.
	 *
	 * @return void
	 */
	public function testPickRefusesBlankAndLong(): void {
		self::assertSame('x', CopyValues::pick('  x ', 'nl'));
		self::assertNull(CopyValues::pick('   ', 'nl'));
		self::assertNull(CopyValues::pick(null, 'nl'));
		self::assertSame(str_repeat('a', CopyValues::MAX_LENGTH), CopyValues::pick(str_repeat('a', CopyValues::MAX_LENGTH), 'nl'));
		self::assertNull(CopyValues::pick(str_repeat('a', CopyValues::MAX_LENGTH + 1), 'nl'));
	}//end testPickRefusesBlankAndLong()

	/**
	 * Picked keys keep only the spec keys that hold a usable value.
	 *
	 * @return void
	 */
	public function testPickedKeys(): void {
		$values = ['a' => ['nl' => 'Een'], 'b' => '', 'c' => 'Drie'];
		self::assertSame(['a' => 'Een', 'c' => 'Drie'], CopyValues::pickedKeys($values, ['keys' => ['a', 'b', 'c', 'd'], 'language' => 'nl']));
	}//end testPickedKeys()

	/**
	 * A link needs a label and an http(s) or root-relative address.
	 *
	 * @return void
	 */
	public function testLink(): void {
		self::assertSame(['label' => 'Home', 'url' => '/start'], CopyValues::link(['label' => 'Home', 'url' => '/start'], 'nl'));
		self::assertSame(['label' => 'Site', 'url' => 'https://x.test'], CopyValues::link(['label' => ['nl' => 'Site'], 'url' => 'https://x.test'], 'nl'));
		self::assertNull(CopyValues::link(['label' => 'Bad', 'url' => 'javascript:alert(1)'], 'nl'));
		self::assertNull(CopyValues::link(['label' => '', 'url' => '/x'], 'nl'));
		self::assertNull(CopyValues::link(['url' => '/x'], 'nl'));
	}//end testLink()

	/**
	 * Only absolute http(s) urls and single-slash paths are addresses.
	 *
	 * @return void
	 */
	public function testIsAddress(): void {
		self::assertTrue(CopyValues::isAddress('http://a.test/x'));
		self::assertTrue(CopyValues::isAddress('HTTPS://a.test'));
		self::assertTrue(CopyValues::isAddress('/path'));
		self::assertFalse(CopyValues::isAddress('//evil.test'));
		self::assertFalse(CopyValues::isAddress('ftp://a.test'));
		self::assertFalse(CopyValues::isAddress('/has space'));
	}//end testIsAddress()

	/**
	 * Snake case keys become camel case, and only() fills missing keys with null.
	 *
	 * @return void
	 */
	public function testCamelOnlyAndPicked(): void {
		self::assertSame('helpUrlText', CopyValues::camel('help_url_text'));
		self::assertSame(['a' => 1, 'z' => null], CopyValues::only(['a' => 1, 'b' => 2], ['a', 'z']));
		self::assertSame(['helpText' => 'Hulp'], CopyValues::picked(['help_text' => 'Hulp', 'empty_one' => ''], 'nl'));
	}//end testCamelOnlyAndPicked()
}//end class
