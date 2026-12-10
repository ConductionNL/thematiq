<?php

/**
 * ScheduledSwitchTargets: the display name a refusal gives a set.
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V.
 *
 * @spec openspec/specs/scheduled-switch/spec.md#requirement-an-administrator-plans-a-switch
 */

declare(strict_types=1);

namespace OCA\Thematiq\Tests\Unit\Service;

use OCA\Thematiq\Service\ActiveTokenSetService;
use OCA\Thematiq\Service\ScheduledCoreThemingSync;
use OCA\Thematiq\Service\ScheduledSwitchTargets;
use OCA\Thematiq\Service\TokenSetService;
use PHPUnit\Framework\Attributes\CoversClass;
use PHPUnit\Framework\TestCase;

/**
 * A listed set with a name is called by it; any other set by its id.
 */
#[CoversClass(ScheduledSwitchTargets::class)]
final class ScheduledSwitchTargetsTest extends TestCase {

	/**
	 * The name, an unnamed set and an unlisted one.
	 *
	 * @return void
	 */
	public function testASetIsCalledByItsNameOrElseItsId(): void {
		$tokenSets = $this->createMock(originalClassName: TokenSetService::class);
		$tokenSets->method('getAvailableTokenSets')->willReturn(
			[['id' => 'rijkshuisstijl', 'name' => 'Rijkshuisstijl'], ['id' => 'naamloos', 'name' => '']]
		);
		$targets = new ScheduledSwitchTargets(
			activeTokenSet: $this->createMock(originalClassName: ActiveTokenSetService::class),
			tokenSets: $tokenSets,
			coreSync: $this->createMock(originalClassName: ScheduledCoreThemingSync::class)
		);

		$this->assertSame(expected: 'Rijkshuisstijl', actual: $targets->tokenSetName(tokenSet: 'rijkshuisstijl'));
		$this->assertSame(expected: 'naamloos', actual: $targets->tokenSetName(tokenSet: 'naamloos'));
		$this->assertSame(expected: 'custom-weg', actual: $targets->tokenSetName(tokenSet: 'custom-weg'));
	}//end testASetIsCalledByItsNameOrElseItsId()
}//end class
