<?php

/**
 * Tests for the text, language-map and address checks of AppMenuExternalAppFields.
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

use OCA\Thematiq\Service\AppMenuExternalAppFields;
use PHPUnit\Framework\Attributes\CoversClass;
use PHPUnit\Framework\Attributes\DataProvider;
use PHPUnit\Framework\TestCase;

/**
 * Words are a text or a language map; an address is https, or http on loopback.
 */
#[CoversClass(AppMenuExternalAppFields::class)]
final class AppMenuExternalAppFieldsTest extends TestCase {

	/**
	 * A text and a valid language map are kept, an empty map text collapses to an empty string.
	 *
	 * @return void
	 */
	public function testWordsKeepsAllowedTextAndMaps(): void {
		$this->assertSame(expected: 'Archief', actual: AppMenuExternalAppFields::words(value: ' Archief ', max: 20));
		$this->assertSame(
			expected: ['nl' => 'archief', 'en' => 'archive'],
			actual: AppMenuExternalAppFields::words(value: ['nl' => 'archief', 'en' => 'archive'], max: 20)
		);
		$this->assertSame(expected: '', actual: AppMenuExternalAppFields::words(value: ['nl' => ''], max: 20));
	}//end testWordsKeepsAllowedTextAndMaps()

	/**
	 * Bad maps are refused: empty, too large, a bad language key or a bad text.
	 *
	 * @return void
	 */
	public function testWordsRefusesBadMaps(): void {
		$this->assertNull(actual: AppMenuExternalAppFields::words(value: [], max: 20));
		$this->assertNull(actual: AppMenuExternalAppFields::words(value: array_fill(0, 21, 'x'), max: 20));
		$this->assertNull(actual: AppMenuExternalAppFields::words(value: ['not a language!' => 'x'], max: 20));
		$this->assertNull(actual: AppMenuExternalAppFields::words(value: [0 => 'x'], max: 20));
		$this->assertNull(actual: AppMenuExternalAppFields::words(value: ['nl' => '<b>x</b>'], max: 20));
		$this->assertNull(actual: AppMenuExternalAppFields::words(value: 5, max: 20));
	}//end testWordsRefusesBadMaps()

	/**
	 * Allowed addresses come back trimmed.
	 *
	 * @param string $value The address.
	 *
	 * @return void
	 */
	#[DataProvider('allowedAddresses')]
	public function testAddressAllowsHttpsAndLoopbackHttp(string $value): void {
		$this->assertSame(expected: trim($value), actual: AppMenuExternalAppFields::address(value: $value));
	}//end testAddressAllowsHttpsAndLoopbackHttp()

	/**
	 * Refused addresses.
	 *
	 * @param mixed $value The address.
	 *
	 * @return void
	 */
	#[DataProvider('refusedAddresses')]
	public function testAddressRefusesTheRest(mixed $value): void {
		$this->assertNull(actual: AppMenuExternalAppFields::address(value: $value));
	}//end testAddressRefusesTheRest()

	/**
	 * Addresses that are allowed.
	 *
	 * @return array<string, array<int, string>> The cases.
	 */
	public static function allowedAddresses(): array {
		return [
			'https'         => ['https://mail.example.nl/inbox'],
			'padded'        => ['  https://mail.example.nl  '],
			'loopback http' => ['http://localhost:8080/app'],
			'ipv4 loopback' => ['http://127.0.0.1/app'],
		];
	}//end allowedAddresses()

	/**
	 * Addresses that are refused.
	 *
	 * @return array<string, array<int, mixed>> The cases.
	 */
	public static function refusedAddresses(): array {
		return [
			'not a string' => [42],
			'no host'      => ['https:///path'],
			'credentials'  => ['https://user@mail.example.nl'],
			'whitespace'   => ['https://mail.example.nl/a b'],
			'plain http'   => ['http://mail.example.nl'],
			'javascript'   => ['javascript://example.nl/%0Aalert(1)'],
			'too long'     => ['https://example.nl/' . str_repeat('a', 2001)],
		];
	}//end refusedAddresses()
}//end class
