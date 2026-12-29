<?php

/**
 * Unit tests for TokenSetFileLocation, which says which token set ids exist and what they are called.
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V.
 *
 * @spec openspec/specs/token-sets/spec.md
 */

declare(strict_types=1);

namespace OCA\Thematiq\Tests\Unit\Service;

use OCA\Thematiq\Service\TokenSetFileLocation;
use OCA\Thematiq\Service\TokenSetService;
use OCP\App\IAppManager;
use PHPUnit\Framework\Attributes\DataProvider;
use PHPUnit\Framework\MockObject\MockObject;
use PHPUnit\Framework\TestCase;

/**
 * Tests for TokenSetFileLocation.
 */
class TokenSetFileLocationTest extends TestCase {
	/**
	 * The token set service.
	 *
	 * @var TokenSetService&MockObject
	 */
	private TokenSetService&MockObject $tokenSets;

	/**
	 * The location under test.
	 *
	 * @var TokenSetFileLocation
	 */
	private TokenSetFileLocation $location;

	/**
	 * Build the location over a mocked token set service.
	 *
	 * @return void
	 */
	protected function setUp(): void {
		$this->tokenSets = $this->createMock(type: TokenSetService::class);
		$this->location  = new TokenSetFileLocation(
			tokenSets: $this->tokenSets,
			appManager: $this->createMock(type: IAppManager::class)
		);
	}//end setUp()

	/**
	 * A well-formed id the list has is known.
	 *
	 * @return void
	 */
	public function testAKnownWellFormedIdIsKnown(): void {
		$this->tokenSets->method('isValidTokenSet')->with('rijkshuisstijl')->willReturn(true);

		$this->assertTrue(condition: $this->location->knows(id: 'rijkshuisstijl'));
	}//end testAKnownWellFormedIdIsKnown()

	/**
	 * A well-formed id the list does not have is not known.
	 *
	 * @return void
	 */
	public function testAnUnlistedIdIsNotKnown(): void {
		$this->tokenSets->method('isValidTokenSet')->willReturn(false);

		$this->assertFalse(condition: $this->location->knows(id: 'ghost'));
	}//end testAnUnlistedIdIsNotKnown()

	/**
	 * Ids with the wrong shape.
	 *
	 * @return array<string, array{0: string}>
	 */
	public static function malformedIds(): array {
		return [
			'empty'              => [''],
			'uppercase'          => ['Rijks'],
			'leading dash'       => ['-rijks'],
			'path traversal'     => ['../etc'],
			'slash'              => ['a/b'],
			'underscore'         => ['a_b'],
		];
	}//end malformedIds()

	/**
	 * A malformed id is refused without asking the list, whatever the list would say.
	 *
	 * @param string $id The malformed id.
	 *
	 * @return void
	 */
	#[DataProvider('malformedIds')]
	public function testAMalformedIdIsNeverKnown(string $id): void {
		$this->tokenSets->expects($this->never())->method('isValidTokenSet');

		$this->assertFalse(condition: $this->location->knows(id: $id));
	}//end testAMalformedIdIsNeverKnown()

	/**
	 * A set's name comes from the list.
	 *
	 * @return void
	 */
	public function testNameOfReturnsTheListedName(): void {
		$this->tokenSets->method('getAvailableTokenSets')->willReturn(
			[
				['id' => 'a', 'name' => 'Alpha'],
				['id' => 'b', 'name' => 'Beta'],
			]
		);

		$this->assertSame(expected: 'Beta', actual: $this->location->nameOf(id: 'b'));
	}//end testNameOfReturnsTheListedName()

	/**
	 * Without a listed name the id is the name.
	 *
	 * @return void
	 */
	public function testNameOfFallsBackToTheId(): void {
		$this->tokenSets->method('getAvailableTokenSets')->willReturn(
			[
				['id' => 'a', 'name' => 'Alpha'],
				['id' => 'nameless'],
			]
		);

		$this->assertSame(expected: 'nameless', actual: $this->location->nameOf(id: 'nameless'));
		$this->assertSame(expected: 'unlisted', actual: $this->location->nameOf(id: 'unlisted'));
	}//end testNameOfFallsBackToTheId()
}//end class
