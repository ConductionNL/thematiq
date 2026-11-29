<?php

/**
 * Tests for AuditActorResolver.
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V.
 *
 * @spec openspec/specs/theming-audit/spec.md
 */

declare(strict_types=1);

namespace OCA\Thematiq\Tests\Unit\Service;

use OCA\Thematiq\Service\AuditActorResolver;
use OCP\Group\ISubAdmin;
use OCP\IGroupManager;
use OCP\IUser;
use OCP\IUserManager;
use PHPUnit\Framework\TestCase;

/**
 * The Log names an actor over their role, as TqLogboek draws it.
 */
class AuditActorResolverTest extends TestCase {

	/**
	 * A user with a display name.
	 *
	 * @param string $name The display name.
	 *
	 * @return IUser The user.
	 */
	private function user(string $name): IUser {
		$user = $this->createMock(originalClassName: IUser::class);
		$user->method('getDisplayName')->willReturn($name);

		return $user;
	}//end user()

	/**
	 * Administrators, sub-admins, plain users, occ, background jobs and gone users.
	 *
	 * @return void
	 */
	public function testNamesEachActorOverTheirRole(): void {
		$ruud = $this->user(name: 'Ruud van Dijk');
		$joke = $this->user(name: 'Joke de Wit');
		$piet = $this->user(name: 'Piet');
		$users = $this->createMock(originalClassName: IUserManager::class);
		$users->expects($this->exactly(4))->method('get')->willReturnMap([
			['ruud', $ruud],
			['joke', $joke],
			['piet', $piet],
			['gone', null],
		]);
		$groups = $this->createMock(originalClassName: IGroupManager::class);
		$groups->method('isAdmin')->willReturnCallback(static fn (string $uid): bool => $uid === 'ruud');
		$subAdmins = $this->createMock(originalClassName: ISubAdmin::class);
		$subAdmins->method('isSubAdmin')->willReturnCallback(static fn (IUser $user): bool => $user === $joke);

		$entries = (new AuditActorResolver(users: $users, groups: $groups, subAdmins: $subAdmins))->describe(entries: [
			['actor' => 'ruud', 'action' => 'token_set_changed'],
			['actor' => 'joke'],
			['actor' => 'piet'],
			['actor' => 'cli'],
			['actor' => 'system'],
			['actor' => 'gone'],
			['actor' => 'ruud'],
		]);

		$this->assertSame(
			expected: [
				['Ruud van Dijk', 'administrator'],
				['Joke de Wit', 'subadmin'],
				['Piet', 'user'],
				['', 'occ'],
				['', 'system'],
				['gone', ''],
				['Ruud van Dijk', 'administrator'],
			],
			actual: array_map(static fn (array $e): array => [$e['actorName'], $e['actorRole']], $entries)
		);
		$this->assertSame(expected: 'token_set_changed', actual: $entries[0]['action']);
	}//end testNamesEachActorOverTheirRole()
}//end class
