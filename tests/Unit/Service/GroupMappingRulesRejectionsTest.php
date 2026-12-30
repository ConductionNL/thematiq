<?php

/**
 * The refusals of a group mapping entry: an unknown group, an unavailable token set and a second entry for a group.
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V.
 *
 * @category  Test
 * @package   OCA\Thematiq\Tests\Unit\Service
 * @author    Conduction <info@conduction.nl>
 * @copyright 2026 Conduction B.V.
 * @license   EUPL-1.2 https://joinup.ec.europa.eu/collection/eupl/eupl-text-eupl-12
 * @link      https://github.com/ConductionNL/thematiq
 *
 * @spec openspec/specs/per-group-theming/spec.md
 */

declare(strict_types=1);

namespace OCA\Thematiq\Tests\Unit\Service;

use OCA\Thematiq\Service\Exception\GroupThemingValidationException;
use OCA\Thematiq\Service\GroupEntryRun;
use OCA\Thematiq\Service\GroupMappingRules;
use OCA\Thematiq\Service\TokenSetService;
use OCP\IGroupManager;
use PHPUnit\Framework\Attributes\CoversClass;
use PHPUnit\Framework\Attributes\UsesClass;
use PHPUnit\Framework\TestCase;

/**
 * A mapping entry that names an unknown group or set, or repeats a group, is refused with the entry and the reason.
 */
#[CoversClass(GroupMappingRules::class)]
#[UsesClass(GroupEntryRun::class)]
#[UsesClass(GroupThemingValidationException::class)]
class GroupMappingRulesRejectionsTest extends TestCase {

	/**
	 * Build the rules over a group manager that knows the given groups and a token set service that offers the given sets.
	 *
	 * @param list<string> $groups The group ids that exist.
	 * @param list<string> $sets   The token set ids that are available.
	 *
	 * @return GroupMappingRules The rules.
	 */
	private function rules(array $groups, array $sets): GroupMappingRules {
		$groupManager = $this->createStub(type: IGroupManager::class);
		$groupManager->method('groupExists')->willReturnCallback(static fn (string $id): bool => in_array($id, $groups, true));

		$tokenSets = $this->createStub(type: TokenSetService::class);
		$tokenSets->method('isValidTokenSet')->willReturnCallback(static fn (string $id): bool => in_array($id, $sets, true));

		return new GroupMappingRules(groups: $groupManager, tokenSets: $tokenSets);
	}//end rules()

	/**
	 * A group that does not exist is refused with the entry and the group's name, and it is not marked seen.
	 *
	 * @spec openspec/specs/per-group-theming/spec.md#scenario-unknown-group-or-set-is-rejected-without-partial-writes
	 *
	 * @return void
	 */
	public function testAnUnknownGroupIsRefused(): void {
		$entry = ['group' => 'ghost', 'tokenSet' => 'baarn'];
		$run   = new GroupEntryRun(storedSetOf: static fn (string $group): ?string => null);

		try {
			$this->rules(groups: ['gemeente-a'], sets: ['baarn'])->validate(entry: $entry, run: $run);
			$this->fail(message: 'an unknown group must be refused');
		} catch (GroupThemingValidationException $e) {
			$this->assertSame(expected: $entry, actual: $e->getEntry());
			$this->assertSame(expected: 'Group "ghost" does not exist.', actual: $e->getReason());
		}

		$this->assertSame(expected: [], actual: $run->seenGroups);
	}//end testAnUnknownGroupIsRefused()

	/**
	 * A token set that is not available is refused with the entry and the set's name, and the group is not marked seen.
	 *
	 * @spec openspec/specs/per-group-theming/spec.md#scenario-unknown-group-or-set-is-rejected-without-partial-writes
	 *
	 * @return void
	 */
	public function testAnUnavailableTokenSetIsRefused(): void {
		$entry = ['group' => 'gemeente-a', 'tokenSet' => 'nonexistent'];
		$run   = new GroupEntryRun(storedSetOf: static fn (string $group): ?string => null);

		try {
			$this->rules(groups: ['gemeente-a'], sets: ['baarn'])->validate(entry: $entry, run: $run);
			$this->fail(message: 'an unavailable token set must be refused');
		} catch (GroupThemingValidationException $e) {
			$this->assertSame(expected: $entry, actual: $e->getEntry());
			$this->assertSame(expected: 'Token set "nonexistent" is not available.', actual: $e->getReason());
			$this->assertNull(actual: $e->getRestrictedSet());
		}

		$this->assertSame(expected: [], actual: $run->seenGroups);
	}//end testAnUnavailableTokenSetIsRefused()

	/**
	 * A second entry for a group the run already saw is refused, saying one entry per group is allowed.
	 *
	 * @spec openspec/specs/per-group-theming/spec.md#scenario-duplicate-group-entries-are-rejected
	 *
	 * @return void
	 */
	public function testASecondEntryForAGroupIsRefused(): void {
		$rules = $this->rules(groups: ['gemeente-a'], sets: ['baarn']);
		$run   = new GroupEntryRun(storedSetOf: static fn (string $group): ?string => null);

		$first = $rules->validate(entry: ['group' => 'gemeente-a', 'tokenSet' => 'baarn'], run: $run);
		$this->assertSame(expected: 'gemeente-a', actual: $first['group']);
		$this->assertSame(expected: ['gemeente-a' => true], actual: $run->seenGroups);

		$second = ['group' => 'gemeente-a', 'tokenSet' => 'baarn'];
		try {
			$rules->validate(entry: $second, run: $run);
			$this->fail(message: 'a second entry for one group must be refused');
		} catch (GroupThemingValidationException $e) {
			$this->assertSame(expected: $second, actual: $e->getEntry());
			$this->assertSame(
				expected: 'Only one mapping entry is allowed per group ("gemeente-a" appears more than once).',
				actual: $e->getReason()
			);
		}
	}//end testASecondEntryForAGroupIsRefused()
}//end class
