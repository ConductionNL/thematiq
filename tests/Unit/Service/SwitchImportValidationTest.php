<?php

/**
 * Unit tests for SwitchImportValidation, the check a bundle's planned switches pass before import.
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V.
 *
 * @spec openspec/specs/scheduled-switch/spec.md
 */

declare(strict_types=1);

namespace OCA\Thematiq\Tests\Unit\Service;

use OCA\Thematiq\Service\ScheduledSwitchStore;
use OCA\Thematiq\Service\SwitchImportValidation;
use OCP\IConfig;
use PHPUnit\Framework\Attributes\CoversClass;
use PHPUnit\Framework\Attributes\UsesClass;
use PHPUnit\Framework\TestCase;

/**
 * Well-formed switches are accepted in UTC; every wrong or overlapping one is refused with its index.
 *
 * @spec openspec/specs/scheduled-switch/spec.md
 */
#[CoversClass(SwitchImportValidation::class)]
#[UsesClass(ScheduledSwitchStore::class)]
final class SwitchImportValidationTest extends TestCase {

	/**
	 * Validate $raw against a real store, with the given sets known.
	 *
	 * @param mixed              $raw   The bundle's scheduledSwitches value.
	 * @param array<int, string> $known The token sets that exist.
	 *
	 * @return array{entries: array<int, array<string, mixed>>, errors: array<int, string>}
	 */
	private function validate(mixed $raw, array $known = ['rijkshuisstijl', 'zuiddrecht']): array {
		$store = new ScheduledSwitchStore(config: $this->createStub(type: IConfig::class));

		return (new SwitchImportValidation(store: $store))->validate(
			raw: $raw,
			setExists: static fn (string $set): bool => in_array(needle: $set, haystack: $known, strict: true)
		);
	}//end validate()

	/**
	 * A value that is not a list is refused as a whole.
	 *
	 * @return void
	 */
	public function testAValueThatIsNotAListIsRefused(): void {
		$expected = ['entries' => [], 'errors' => ['"config.scheduledSwitches" must be a list.']];

		$this->assertSame(expected: $expected, actual: $this->validate(raw: ['a' => []]));
		$this->assertSame(expected: $expected, actual: $this->validate(raw: 'soon'));
	}//end testAValueThatIsNotAListIsRefused()

	/**
	 * A good entry is stored in UTC as planned, with its author and creation time kept.
	 *
	 * @return void
	 */
	public function testAGoodEntryIsAcceptedInUtcAsPlanned(): void {
		$result = $this->validate(
			raw: [
				[
					'id' => 'kings-day',
					'tokenSet' => 'zuiddrecht',
					'startAt' => '2027-04-27T08:00:00+02:00',
					'endAt' => '2027-04-28T00:00:00+02:00',
					'createdBy' => 'admin',
					'createdAt' => '2026-12-30T07:00:00Z',
					'status' => 'done',
				],
			]
		);

		$this->assertSame(expected: [], actual: $result['errors']);
		$this->assertSame(
			expected: [
				[
					'id' => 'kings-day',
					'tokenSet' => 'zuiddrecht',
					'startAt' => '2027-04-27T06:00:00Z',
					'endAt' => '2027-04-27T22:00:00Z',
					'createdBy' => 'admin',
					'createdAt' => '2026-12-30T07:00:00Z',
					'status' => 'planned',
				],
			],
			actual: $result['entries']
		);
	}//end testAGoodEntryIsAcceptedInUtcAsPlanned()

	/**
	 * An entry without an end is open-ended; missing author fields become empty strings.
	 *
	 * @return void
	 */
	public function testAnEntryWithoutAnEndIsOpenEnded(): void {
		$result = $this->validate(raw: [['id' => 'a', 'tokenSet' => 'rijkshuisstijl', 'startAt' => '2027-01-01T00:00:00Z']]);

		$this->assertSame(expected: [], actual: $result['errors']);
		$this->assertNull(actual: $result['entries'][0]['endAt']);
		$this->assertSame(expected: '', actual: $result['entries'][0]['createdBy']);
		$this->assertSame(expected: '', actual: $result['entries'][0]['createdAt']);
	}//end testAnEntryWithoutAnEndIsOpenEnded()

	/**
	 * Each kind of wrong entry is refused with its index and reason, and the good ones still pass.
	 *
	 * @return void
	 */
	public function testEachWrongEntryIsRefusedWithItsIndexAndReason(): void {
		$result = $this->validate(
			raw: [
				'not a map',
				['id' => 7, 'tokenSet' => 'zuiddrecht', 'startAt' => '2027-01-01T00:00:00Z'],
				['id' => 'b', 'tokenSet' => 'zuiddrecht', 'startAt' => 'tomorrow'],
				['id' => 'c', 'tokenSet' => 'zuiddrecht', 'startAt' => '2027-01-01T00:00:00Z', 'endAt' => 'later'],
				['id' => 'd', 'tokenSet' => 'zuiddrecht', 'startAt' => '2027-02-01T10:00:00Z', 'endAt' => '2027-02-01T10:00:00Z'],
				['id' => 'e', 'tokenSet' => 'unknown', 'startAt' => '2027-03-01T00:00:00Z'],
				['id' => 'f', 'tokenSet' => 'zuiddrecht', 'startAt' => '2027-05-01T00:00:00Z', 'endAt' => '2027-05-02T00:00:00Z'],
			]
		);

		$this->assertSame(
			expected: [
				'Planned switch 0: needs a string "id" and "tokenSet".',
				'Planned switch 1: needs a string "id" and "tokenSet".',
				'Planned switch 2: a time does not parse.',
				'Planned switch 3: a time does not parse.',
				'Planned switch 4: the end is not after the start.',
				'Planned switch 5: token set "unknown" is neither installed nor in this bundle.',
			],
			actual: $result['errors']
		);
		$this->assertSame(expected: ['f'], actual: array_column(array: $result['entries'], column_key: 'id'));
	}//end testEachWrongEntryIsRefusedWithItsIndexAndReason()

	/**
	 * An entry overlapping one accepted before it is refused, naming the earlier one; touching windows pass.
	 *
	 * @return void
	 */
	public function testAnEntryOverlappingAnAcceptedOneIsRefused(): void {
		$result = $this->validate(
			raw: [
				['id' => 'first', 'tokenSet' => 'zuiddrecht', 'startAt' => '2027-06-01T10:00:00Z', 'endAt' => '2027-06-01T12:00:00Z'],
				['id' => 'second', 'tokenSet' => 'rijkshuisstijl', 'startAt' => '2027-06-01T11:00:00Z', 'endAt' => '2027-06-01T13:00:00Z'],
				['id' => 'third', 'tokenSet' => 'rijkshuisstijl', 'startAt' => '2027-06-01T12:00:00Z', 'endAt' => '2027-06-01T14:00:00Z'],
			]
		);

		$this->assertSame(expected: ['Planned switch 1 overlaps planned switch first.'], actual: $result['errors']);
		$this->assertSame(expected: ['first', 'third'], actual: array_column(array: $result['entries'], column_key: 'id'));
	}//end testAnEntryOverlappingAnAcceptedOneIsRefused()
}//end class
