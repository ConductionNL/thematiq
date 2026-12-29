<?php

/**
 * Unit tests for SetupAudience: whether the signed-in user is an administrator.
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
 * @spec openspec/specs/first-time-setup/spec.md
 */

declare(strict_types=1);

namespace OCA\Thematiq\Tests\Unit\Service;

use OCA\Thematiq\Service\SetupAudience;
use OCP\IGroupManager;
use OCP\IUser;
use OCP\IUserSession;
use PHPUnit\Framework\TestCase;

/**
 * Tests that only a signed-in administrator is in the setup audience.
 */
class SetupAudienceTest extends TestCase {
	/**
	 * Build the audience for a session user and the admin answer of the group manager.
	 *
	 * @param string|null $uid     The signed-in user, or null for an anonymous visitor.
	 * @param bool        $isAdmin Whether the group manager calls that user an administrator.
	 *
	 * @return SetupAudience
	 */
	private function audience(?string $uid, bool $isAdmin): SetupAudience {
		$user = null;
		if ($uid !== null) {
			$user = $this->createMock(type: IUser::class);
			$user->method('getUID')->willReturn($uid);
		}

		$session = $this->createMock(type: IUserSession::class);
		$session->method('getUser')->willReturn($user);
		$groups = $this->createMock(type: IGroupManager::class);
		$groups->method('isAdmin')->with('alice')->willReturn($isAdmin);

		return new SetupAudience(userSession: $session, groupManager: $groups);
	}//end audience()

	/**
	 * An administrator is in the audience.
	 *
	 * @return void
	 */
	public function testAdministratorIsInTheAudience(): void {
		$this->assertTrue(condition: $this->audience(uid: 'alice', isAdmin: true)->isAdministrator());
	}//end testAdministratorIsInTheAudience()

	/**
	 * A signed-in user who is not an administrator is not.
	 *
	 * @return void
	 */
	public function testOrdinaryUserIsNot(): void {
		$this->assertFalse(condition: $this->audience(uid: 'alice', isAdmin: false)->isAdministrator());
	}//end testOrdinaryUserIsNot()

	/**
	 * Nobody signed in means no administrator, and the group manager is never asked.
	 *
	 * @return void
	 */
	public function testAnonymousVisitorIsNot(): void {
		$session = $this->createMock(type: IUserSession::class);
		$session->method('getUser')->willReturn(null);
		$groups = $this->createMock(type: IGroupManager::class);
		$groups->expects($this->never())->method('isAdmin');

		$this->assertFalse(condition: (new SetupAudience(userSession: $session, groupManager: $groups))->isAdministrator());
	}//end testAnonymousVisitorIsNot()
}//end class
