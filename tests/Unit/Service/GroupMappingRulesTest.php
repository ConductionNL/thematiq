<?php

/**
 * The rules for one group mapping entry: the restricted-set refusal and the unmapped group.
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
use OCA\Thematiq\Service\RestrictedSetGate;
use OCA\Thematiq\Service\TokenSetService;
use OCP\IGroupManager;
use PHPUnit\Framework\Attributes\CoversClass;
use PHPUnit\Framework\Attributes\UsesClass;
use PHPUnit\Framework\TestCase;

/**
 * Group mapping rules over mocked groups and token sets.
 */
#[CoversClass(GroupMappingRules::class)]
#[UsesClass(GroupEntryRun::class)]
#[UsesClass(GroupThemingValidationException::class)]
class GroupMappingRulesTest extends TestCase {

	/**
	 * An unconfirmed restricted set is refused, naming the set, and the group is not marked seen.
	 *
	 * @return void
	 */
	public function testAnUnconfirmedRestrictedSetIsRefused(): void {
		$groups = $this->createMock(originalClassName: IGroupManager::class);
		$groups->method('groupExists')->willReturn(true);
		$gate = $this->createMock(originalClassName: RestrictedSetGate::class);
		$gate->expects($this->once())->method('refuses')->with('rijkshuisstijl', 'nldesign')->willReturn(true);
		$tokenSets = $this->createMock(originalClassName: TokenSetService::class);
		$tokenSets->method('isValidTokenSet')->willReturn(true);
		$tokenSets->method('licenceGate')->willReturn($gate);
		$asked = [];
		$run   = new GroupEntryRun(
			storedSetOf: function (string $group) use (&$asked): ?string {
				$asked[] = $group;
				return 'nldesign';
			}
		);
		$entry = ['group' => 'staff', 'tokenSet' => 'rijkshuisstijl'];

		try {
			(new GroupMappingRules(groups: $groups, tokenSets: $tokenSets))->validate(entry: $entry, run: $run);
			$this->fail('an unconfirmed restricted set must be refused');
		} catch (GroupThemingValidationException $e) {
			$this->assertSame(expected: 'rijkshuisstijl', actual: $e->getRestrictedSet());
			$this->assertSame(expected: $entry, actual: $e->getEntry());
			$this->assertSame(expected: 'Token set "rijkshuisstijl" is restricted to its owner and has not been confirmed.', actual: $e->getReason());
		}

		$this->assertSame(expected: ['staff'], actual: $asked);
		$this->assertSame(expected: [], actual: $run->seenGroups);
	}//end testAnUnconfirmedRestrictedSetIsRefused()

	/**
	 * The refusal for a group without a stored entry carries the entry and the reason.
	 *
	 * @return void
	 */
	public function testUnmappedNamesTheEntry(): void {
		$rules = new GroupMappingRules(
			groups: $this->createMock(originalClassName: IGroupManager::class),
			tokenSets: $this->createMock(originalClassName: TokenSetService::class)
		);
		$entry = ['group' => 'ghost'];

		$e = $rules->unmapped(entry: $entry);

		$this->assertSame(expected: $entry, actual: $e->getEntry());
		$this->assertSame(expected: 'The group has no mapping entry.', actual: $e->getReason());
		$this->assertNull($e->getRestrictedSet());
	}//end testUnmappedNamesTheEntry()
}//end class
