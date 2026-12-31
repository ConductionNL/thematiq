<?php

/**
 * The theming block of a token set entry: present as the manifest gives it, absent when it has none, never padded with nulls.
 *
 * @category Test
 * @package  OCA\Thematiq\Tests\Unit\Service
 *
 * @author    Conduction Development Team <info@conduction.nl>
 * @copyright 2026 Conduction B.V.
 * @license   EUPL-1.2 https://joinup.ec.europa.eu/collection/eupl/eupl-text-eupl-12
 *
 * @link https://github.com/ConductionNL/thematiq
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>
 *
 * @spec openspec/specs/theming-sync-dialog/spec.md
 */

declare(strict_types=1);

namespace OCA\Thematiq\Tests\Unit\Service;

use OCA\Thematiq\Service\RestrictedSetGate;
use OCA\Thematiq\Service\TokenSetEntryBuilder;
use OCA\Thematiq\Service\TokenSetShippedWarnings;
use PHPUnit\Framework\TestCase;
use Psr\Log\LoggerInterface;
use ReflectionClass;

/**
 * The catalogue entry of a set carries its theming block as the manifest gives it, and none when there is none.
 *
 * The entry is built for a custom set, so no shipped audit runs and only the theming block is under test.
 */
class TokenSetEntryThemingTest extends TestCase {

	/**
	 * The entry of a custom set with the given manifest metadata.
	 *
	 * @param array<string, mixed> $meta The set's manifest entry.
	 *
	 * @return array<string, mixed> The catalogue entry.
	 */
	private function entry(array $meta): array {
		$gate = $this->createMock(type: RestrictedSetGate::class);
		$gate->method('licenceOf')->willReturn(null);

		$builder = new TokenSetEntryBuilder(
			warnings: (new ReflectionClass(TokenSetShippedWarnings::class))->newInstanceWithoutConstructor(),
			hooks: ['logger' => $this->createMock(type: LoggerInterface::class), 'licenceGate' => static fn (): RestrictedSetGate => $gate]
		);

		return $builder->entry(id: 'custom-example', sources: ['appPath' => '/nonexistent', 'custom' => ['custom-example' => $meta]]);
	}//end entry()

	/**
	 * Every theming field the manifest gives is in the entry.
	 *
	 * @spec openspec/specs/theming-sync-dialog/spec.md#scenario-token-set-with-full-theming-metadata
	 *
	 * @return void
	 */
	public function testAllThemingFieldsReachTheEntry(): void {
		$theming = [
			'primary_color' => '#154273',
			'background_color' => '#ffffff',
			'logo' => 'img/logos/example.svg',
			'background' => 'img/backgrounds/example.jpg',
		];

		$entry = $this->entry(meta: ['name' => 'Example', 'theming' => $theming]);

		$this->assertSame(expected: $theming, actual: $entry['theming']);
	}//end testAllThemingFieldsReachTheEntry()

	/**
	 * A set whose manifest has no theming block has none in its entry.
	 *
	 * @spec openspec/specs/theming-sync-dialog/spec.md#scenario-token-set-without-theming-metadata
	 * @spec openspec/specs/theming-sync/spec.md#scenario-token-set-without-theming-metadata
	 *
	 * @return void
	 */
	public function testASetWithoutThemingHasNoThemingKey(): void {
		$entry = $this->entry(meta: ['name' => 'Example']);

		$this->assertArrayNotHasKey(key: 'theming', array: $entry);
	}//end testASetWithoutThemingHasNoThemingKey()

	/**
	 * Only the fields the manifest names are in the entry, and none is padded with null.
	 *
	 * @spec openspec/specs/theming-sync-dialog/spec.md#scenario-token-set-with-partial-theming-metadata
	 *
	 * @return void
	 */
	public function testAPartialThemingBlockIsNotPaddedWithNulls(): void {
		$entry = $this->entry(meta: ['name' => 'Example', 'theming' => ['primary_color' => '#154273']]);

		$this->assertSame(expected: ['primary_color' => '#154273'], actual: $entry['theming']);
	}//end testAPartialThemingBlockIsNotPaddedWithNulls()

	/**
	 * The dark logo is in the entry next to the other theming fields, unchanged.
	 *
	 * @spec openspec/specs/theming-sync/spec.md#scenario-theming-metadata-included-in-api-response
	 *
	 * @return void
	 */
	public function testTheDarkLogoReachesTheEntryWithTheOtherThemingFields(): void {
		$theming = [
			'primary_color' => '#154273',
			'background_color' => '#ffffff',
			'logo' => 'img/logos/example.svg',
			'logo_dark' => 'img/logos/example-dark.svg',
			'background' => 'img/backgrounds/example.jpg',
		];

		$entry = $this->entry(meta: ['name' => 'Example', 'theming' => $theming]);

		$this->assertSame(expected: $theming, actual: $entry['theming']);
		$this->assertSame(expected: 'img/logos/example-dark.svg', actual: $entry['theming']['logo_dark']);
	}//end testTheDarkLogoReachesTheEntryWithTheOtherThemingFields()
}//end class
