<?php

/**
 * Tests for the depth limit of DtcgTokenLeaves.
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

use OCA\Thematiq\Service\DtcgTokenLeaves;
use PHPUnit\Framework\Attributes\CoversClass;
use PHPUnit\Framework\TestCase;

/**
 * Groups nested deeper than the limit are not read.
 */
#[CoversClass(DtcgTokenLeaves::class)]
final class DtcgTokenLeavesDepthTest extends TestCase {

	/**
	 * A token at depth 17 is found; one nested a level deeper is not.
	 *
	 * @return void
	 */
	public function testTokensPastTheDepthLimitAreDropped(): void {
		$token = ['$value' => '#fff', '$type' => 'color'];
		$tree = ['t' => $token];
		for ($i = 15; $i >= 0; $i--) {
			$tree = ['g' . $i => $tree];
		}

		$found = (new DtcgTokenLeaves())->leavesOf(tree: $tree + ['$description' => 'x', '$extensions' => ['a' => $token]]);
		$this->assertCount(expectedCount: 1, haystack: $found);
		$this->assertSame(expected: $token, actual: array_values($found)[0]['token']);
		$this->assertCount(expectedCount: 17, haystack: array_values($found)[0]['path']);

		$deeper = ['g' => $tree];
		$this->assertSame(expected: [], actual: (new DtcgTokenLeaves())->leavesOf(tree: $deeper));
	}//end testTokensPastTheDepthLimitAreDropped()
}//end class
