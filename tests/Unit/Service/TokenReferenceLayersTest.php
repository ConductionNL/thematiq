<?php

/**
 * Unit tests for TokenReferenceLayers: the token names a set reference lists.
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V.
 *
 * @category Test
 * @package  OCA\Thematiq\Tests\Unit\Service
 *
 * @author    Conduction Development Team <dev@conduction.nl>
 * @copyright 2026 Conduction B.V.
 * @license   EUPL-1.2 https://joinup.ec.europa.eu/collection/eupl/eupl-text-eupl-12
 *
 * @link https://conduction.nl
 *
 * @spec openspec/specs/token-reference/spec.md
 */

declare(strict_types=1);

namespace OCA\Thematiq\Tests\Unit\Service;

use OCA\Thematiq\Service\TokenReferenceLayers;
use PHPUnit\Framework\TestCase;

/**
 * Tests the merged, sorted list of token names.
 */
class TokenReferenceLayersTest extends TestCase {
	/**
	 * Defaults and own declarations merge into one sorted list without duplicates.
	 *
	 * @return void
	 */
	public function testNamesMergeDefaultsAndOwnSortedAndUnique(): void {
		$layers = new TokenReferenceLayers(
			defaults: ['--b' => '1', '--a' => '2'],
			own: ['--c' => '3', '--a' => '4'],
			dark: ['--z' => '5'],
			consumers: ['--a' => ['button']],
		);

		$this->assertSame(expected: ['--a', '--b', '--c'], actual: $layers->names());
	}//end testNamesMergeDefaultsAndOwnSortedAndUnique()

	/**
	 * Dark values and consumers do not add names; only defaults and own do.
	 *
	 * @return void
	 */
	public function testDarkAndConsumersAddNoNames(): void {
		$layers = new TokenReferenceLayers(defaults: [], own: [], dark: ['--x' => '1'], consumers: ['--y' => ['a']]);

		$this->assertSame(expected: [], actual: $layers->names());
	}//end testDarkAndConsumersAddNoNames()
}//end class
