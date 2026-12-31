<?php

/**
 * Tests for the whole-request check of the first-time setup.
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V.
 *
 * @spec openspec/specs/first-time-setup/spec.md#requirement-the-setup-contract-is-for-administrators-only-req-tqfs-005
 */

declare(strict_types=1);

namespace OCA\Thematiq\Tests\Unit\Service;

use InvalidArgumentException;
use OCA\Thematiq\Service\ActiveTokenSetService;
use OCA\Thematiq\Service\Exception\RestrictedSetNotConfirmedException;
use OCA\Thematiq\Service\RestrictedSetGate;
use OCA\Thematiq\Service\SetupRequest;
use OCA\Thematiq\Service\TokenSetService;
use PHPUnit\Framework\MockObject\MockObject;
use PHPUnit\Framework\TestCase;

/**
 * An apply request is refused by the first wrong key, and a good one comes back with its defaults filled in.
 */
class SetupRequestTest extends TestCase {

	/**
	 * The licence gate the check asks.
	 *
	 * @var RestrictedSetGate&MockObject
	 */
	private RestrictedSetGate&MockObject $gate;

	/**
	 * The check under test.
	 *
	 * @var SetupRequest
	 */
	private SetupRequest $request;

	/**
	 * Build a request check over a gate that knows `zuiddrecht` as restricted and `amsterdam` as free.
	 *
	 * @return void
	 */
	protected function setUp(): void {
		$this->gate = $this->createMock(type: RestrictedSetGate::class);
		$this->gate->method('isRestricted')->willReturnCallback(fn (string $id): bool => $id === 'zuiddrecht');

		$tokenSets = $this->createMock(type: TokenSetService::class);
		$tokenSets->method('isValidTokenSet')->willReturnCallback(fn (string $id): bool => in_array($id, ['amsterdam', 'zuiddrecht'], true));
		$tokenSets->method('licenceGate')->willReturn($this->gate);

		$active = $this->createMock(type: ActiveTokenSetService::class);
		$active->method('getActive')->willReturn('amsterdam');

		$this->request = new SetupRequest(tokenSets: $tokenSets, active: $active);
	}//end setUp()

	/**
	 * A request with only a set gets every default.
	 *
	 * @return void
	 */
	public function testDefaultsAreFilledIn(): void {
		$checked = $this->request->check(request: ['tokenSet' => 'amsterdam']);

		$this->assertSame(
			expected: [
				'tokenSet' => 'amsterdam',
				'confirmRestricted' => false,
				'nextcloudThemeFollows' => false,
				'loginStyle' => 'house-style',
				'hideSlogan' => false,
				'menu' => ['enabled' => false],
			],
			actual: $checked
		);
	}//end testDefaultsAreFilledIn()

	/**
	 * A key the wizard does not apply is named in the refusal.
	 *
	 * @return void
	 */
	public function testAnUnknownKeyIsRefusedByName(): void {
		$this->expectException(exception: InvalidArgumentException::class);
		$this->expectExceptionMessage(message: 'colour');

		$this->request->check(request: ['tokenSet' => 'amsterdam', 'colour' => 'red']);
	}//end testAnUnknownKeyIsRefusedByName()

	/**
	 * A missing or unknown set is refused as `tokenSet`.
	 *
	 * @return void
	 */
	public function testAMissingOrUnknownSetIsRefused(): void {
		foreach ([[], ['tokenSet' => 'nope'], ['tokenSet' => 7]] as $body) {
			try {
				$this->request->check(request: $body);
				$this->fail(message: 'A request without a known set was accepted.');
			} catch (InvalidArgumentException $e) {
				$this->assertSame(expected: 'tokenSet', actual: $e->getMessage());
			}
		}
	}//end testAMissingOrUnknownSetIsRefused()

	/**
	 * A flag that is not a boolean is refused under its own key.
	 *
	 * @return void
	 */
	public function testAFlagThatIsNotABooleanIsRefused(): void {
		foreach (['nextcloudThemeFollows', 'hideSlogan'] as $key) {
			try {
				$this->request->check(request: ['tokenSet' => 'amsterdam', $key => 'yes']);
				$this->fail(message: 'A string was accepted for ' . $key . '.');
			} catch (InvalidArgumentException $e) {
				$this->assertSame(expected: $key, actual: $e->getMessage());
			}
		}
	}//end testAFlagThatIsNotABooleanIsRefused()

	/**
	 * Only the two login styles pass.
	 *
	 * @return void
	 */
	public function testOnlyTheTwoLoginStylesPass(): void {
		$this->assertSame(
			expected: 'nextcloud',
			actual: $this->request->check(request: ['tokenSet' => 'amsterdam', 'loginStyle' => 'nextcloud'])['loginStyle']
		);

		$this->expectException(exception: InvalidArgumentException::class);
		$this->expectExceptionMessage(message: 'loginStyle');
		$this->request->check(request: ['tokenSet' => 'amsterdam', 'loginStyle' => 'neon']);
	}//end testOnlyTheTwoLoginStylesPass()

	/**
	 * A restricted set that is not confirmed goes through the gate, which refuses it.
	 *
	 * @return void
	 */
	public function testAnUnconfirmedRestrictedSetIsHandedToTheGate(): void {
		$this->gate->expects($this->once())
			->method('assertMayApply')
			->with('zuiddrecht', 'amsterdam')
			->willThrowException(new RestrictedSetNotConfirmedException(tokenSetId: 'zuiddrecht'));

		$this->expectException(exception: RestrictedSetNotConfirmedException::class);
		$this->request->check(request: ['tokenSet' => 'zuiddrecht']);
	}//end testAnUnconfirmedRestrictedSetIsHandedToTheGate()

	/**
	 * A confirmed restricted set passes without asking the gate again.
	 *
	 * @return void
	 */
	public function testAConfirmedRestrictedSetPasses(): void {
		$this->gate->expects($this->never())->method('assertMayApply');

		$checked = $this->request->check(request: ['tokenSet' => 'zuiddrecht', 'confirmRestricted' => true]);

		$this->assertTrue(condition: $checked['confirmRestricted']);
	}//end testAConfirmedRestrictedSetPasses()

	/**
	 * A confirmation for a set that is not restricted is refused as `confirmRestricted`.
	 *
	 * @return void
	 */
	public function testAConfirmationForAFreeSetIsRefused(): void {
		$this->expectException(exception: InvalidArgumentException::class);
		$this->expectExceptionMessage(message: 'confirmRestricted');

		$this->request->check(request: ['tokenSet' => 'amsterdam', 'confirmRestricted' => true]);
	}//end testAConfirmationForAFreeSetIsRefused()

	/**
	 * A menu that is not an object is refused as `menu`.
	 *
	 * @return void
	 */
	public function testAMenuThatIsNotAnObjectIsRefused(): void {
		$this->expectException(exception: InvalidArgumentException::class);
		$this->expectExceptionMessage(message: 'menu');

		$this->request->check(request: ['tokenSet' => 'amsterdam', 'menu' => 'on']);
	}//end testAMenuThatIsNotAnObjectIsRefused()

	/**
	 * A menu key outside the wizard's list is named as `menu.<key>`, and so is a value out of range.
	 *
	 * @return void
	 */
	public function testAMenuKeyOrValueOutOfRangeIsNamedUnderMenu(): void {
		$cases = [
			'menu.mystery' => ['enabled' => true, 'mystery' => 1],
			'menu.columns' => ['enabled' => true, 'columns' => 9],
			'menu.enabled' => ['enabled' => 'yes'],
		];
		foreach ($cases as $expected => $menu) {
			try {
				$this->request->check(request: ['tokenSet' => 'amsterdam', 'menu' => $menu]);
				$this->fail(message: 'The menu for ' . $expected . ' was accepted.');
			} catch (InvalidArgumentException $e) {
				$this->assertSame(expected: $expected, actual: $e->getMessage());
			}
		}
	}//end testAMenuKeyOrValueOutOfRangeIsNamedUnderMenu()

	/**
	 * A valid menu choice keeps `enabled` and the checked defaults.
	 *
	 * @return void
	 */
	public function testAValidMenuKeepsItsChoices(): void {
		$checked = $this->request->check(
			request: ['tokenSet' => 'amsterdam', 'menu' => ['enabled' => true, 'columns' => 3, 'payoff' => false]]
		);

		$this->assertTrue(condition: $checked['menu']['enabled']);
		$this->assertSame(expected: 3, actual: $checked['menu']['columns']);
		$this->assertFalse(condition: $checked['menu']['payoff']);
	}//end testAValidMenuKeepsItsChoices()
}//end class
