<?php

/**
 * Who an audit entry's actor is, as the Log panel names them.
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V.
 *
 * @spec openspec/specs/theming-audit/spec.md
 */

declare(strict_types=1);

namespace OCA\Thematiq\Service;

use OCP\IGroupManager;
use OCP\IUserManager;
use OCP\Group\ISubAdmin;

/**
 * Adds `actorName` and `actorRole` to audit entries. The trail stores the
 * acting uid, `cli` for occ or `system` for a background job (ThemingAuditService);
 * the TqLogboek board names a person over their role ("Ruud van Dijk /
 * administrator", "Administrator / through occ", "System / background job").
 */
class AuditActorResolver {

	/**
	 * Constructor.
	 *
	 * @param IUserManager $users The user manager, for display names.
	 * @param IGroupManager $groups The group manager, for the admin role.
	 * @param ISubAdmin $subAdmins The sub-admin manager, for the sub-admin role.
	 */
	public function __construct(
		private readonly IUserManager $users,
		private readonly IGroupManager $groups,
		private readonly ISubAdmin $subAdmins,
	) {
	}//end __construct()

	/**
	 * The entries with the actor's name and role added; each distinct actor is looked up once.
	 *
	 * @param list<array<string, mixed>> $entries The audit entries.
	 *
	 * @return list<array<string, mixed>> The entries with `actorName` and `actorRole`.
	 *
	 * @spec openspec/specs/theming-audit/spec.md
	 */
	public function describe(array $entries): array {
		$known = [];
		foreach ($entries as $index => $entry) {
			$actor = (string)($entry['actor'] ?? '');
			if (isset($known[$actor]) === false) {
				$known[$actor] = $this->actor(uid: $actor);
			}

			$entries[$index]['actorName'] = $known[$actor]['name'];
			$entries[$index]['actorRole'] = $known[$actor]['role'];
		}

		return $entries;
	}//end describe()

	/**
	 * One actor's name and role: `occ` and `system` for the two non-person actors,
	 * else the user's display name with `administrator`, `subadmin` or `user`.
	 * A user that no longer exists keeps their uid and has no role.
	 *
	 * @param string $uid The stored actor.
	 *
	 * @return array{name: string, role: string} The name and the role key.
	 */
	private function actor(string $uid): array {
		if ($uid === 'cli') {
			return ['name' => '', 'role' => 'occ'];
		}

		if ($uid === 'system' || $uid === '') {
			return ['name' => '', 'role' => 'system'];
		}

		$user = $this->users->get($uid);
		if ($user === null) {
			return ['name' => $uid, 'role' => ''];
		}

		$role = 'user';
		if ($this->groups->isAdmin($uid) === true) {
			$role = 'administrator';
		} else if ($this->subAdmins->isSubAdmin($user) === true) {
			$role = 'subadmin';
		}

		return ['name' => $user->getDisplayName(), 'role' => $role];
	}//end actor()
}//end class
