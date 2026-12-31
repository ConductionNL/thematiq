<?php

/**
 * Tests for AliasWalk.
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

use OCA\Thematiq\Service\AliasWalk;
use PHPUnit\Framework\Attributes\CoversClass;
use PHPUnit\Framework\TestCase;

/**
 * An alias chain remembers the paths it walked and says them as a diagnostic.
 */
#[CoversClass(AliasWalk::class)]
final class AliasWalkTest extends TestCase {

	/**
	 * Only a path on the chain counts as passed.
	 *
	 * @return void
	 */
	public function testPassedIsTrueOnlyForAPathOnTheChain(): void {
		$walk = new AliasWalk(chain: ['color.a', 'color.b'], hops: 1);

		$this->assertTrue($walk->passed(path: 'color.a'));
		$this->assertTrue($walk->passed(path: 'color.b'));
		$this->assertFalse($walk->passed(path: 'color.c'));
		$this->assertFalse((new AliasWalk(chain: []))->passed(path: 'color.a'));
	}

	/**
	 * The chain is joined by arrows, with the next path last when it is given.
	 *
	 * @return void
	 */
	public function testDescribeJoinsTheChainAndTheNextPath(): void {
		$walk = new AliasWalk(chain: ['color.a', 'color.b']);

		$this->assertSame('color.a -> color.b', $walk->describe());
		$this->assertSame('color.a -> color.b -> color.a', $walk->describe(next: 'color.a'));
		$this->assertSame('color.a -> color.b', $walk->describe(), 'describing does not change the chain');
		$this->assertSame(0, $walk->hops);
	}
}//end class
