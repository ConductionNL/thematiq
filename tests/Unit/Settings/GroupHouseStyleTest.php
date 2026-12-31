<?php

/**
 * Unit tests for the delegated "House style of my groups" settings block.
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V.
 *
 * @spec openspec/specs/per-group-theming/spec.md#requirement-a-group-subadmin-chooses-the-house-style-of-a-delegated-group
 */

declare(strict_types=1);

namespace OCA\Thematiq\Tests\Unit\Settings;

use OCA\Thematiq\Service\DelegatedGroupThemingService;
use OCA\Thematiq\Settings\GroupHouseStyle;
use OCP\IL10N;
use OCP\IUser;
use OCP\IUserSession;
use PHPUnit\Framework\TestCase;

/**
 * The block shows in the Theming section only to someone with a delegated group, and writes no app config itself.
 */
class GroupHouseStyleTest extends TestCase {

	/**
	 * A settings block for a signed-in user, a guest, or a user with or without delegated groups.
	 *
	 * @param IUser|null $user The signed-in user, or null for no session.
	 * @param bool $delegated Whether the delegation service reports a delegated group.
	 * @param int $lookups How many times the delegation service must be asked.
	 *
	 * @return GroupHouseStyle
	 */
	private function block(?IUser $user, bool $delegated = false, int $lookups = 0): GroupHouseStyle {
		$session = $this->createStub(type: IUserSession::class);
		$session->method(constraint: 'getUser')->willReturn(value: $user);

		$delegation = $this->createMock(type: DelegatedGroupThemingService::class);
		$delegation->expects(matcher: $this->exactly(count: $lookups))
			->method(constraint: 'hasDelegatedGroups')
			->with('alice')
			->willReturn(value: $delegated);

		$l10n = $this->createStub(type: IL10N::class);
		$l10n->method(constraint: 't')->willReturnArgument(argumentIndex: 0);

		return new GroupHouseStyle(delegation: $delegation, userSession: $session, l10n: $l10n);
	}//end block()

	/**
	 * A user.
	 *
	 * @return IUser
	 */
	private function alice(): IUser {
		$user = $this->createStub(type: IUser::class);
		$user->method(constraint: 'getUID')->willReturn(value: 'alice');

		return $user;
	}//end alice()

	/**
	 * Someone with a delegated group gets the Theming section.
	 *
	 * @return void
	 */
	public function testADelegatedSubadminSeesTheBlockInTheThemingSection(): void {
		$this->assertSame(expected: 'theming', actual: $this->block(user: $this->alice(), delegated: true, lookups: 1)->getSection());
		$this->assertSame(expected: GroupHouseStyle::SECTION, actual: 'theming');
	}//end testADelegatedSubadminSeesTheBlockInTheThemingSection()

	/**
	 * Someone without a delegated group, and a request without a session, get no section.
	 *
	 * @return void
	 */
	public function testNobodyElseSeesTheBlock(): void {
		$this->assertNull(actual: $this->block(user: $this->alice(), delegated: false, lookups: 1)->getSection());
		$this->assertNull(actual: $this->block(user: null, delegated: true, lookups: 0)->getSection());
	}//end testNobodyElseSeesTheBlock()

	/**
	 * The block comes after the main Theming page (priority 50), is named for the administration privileges list and
	 * grants no direct app config write.
	 *
	 * @return void
	 */
	public function testPriorityNameAndConfigGrant(): void {
		$block = $this->block(user: null);

		$this->assertSame(expected: 60, actual: $block->getPriority());
		$this->assertSame(expected: 'House style of my groups', actual: $block->getName());
		$this->assertSame(expected: [], actual: $block->getAuthorizedAppConfig());
	}//end testPriorityNameAndConfigGrant()
}//end class
