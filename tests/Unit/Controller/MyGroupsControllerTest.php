<?php

/**
 * Tests for MyGroupsController.
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V.
 *
 * @category  Tests
 * @package   OCA\Thematiq
 * @author    Conduction <info@conduction.nl>
 * @copyright 2026 Conduction B.V.
 * @license   EUPL-1.2 https://joinup.ec.europa.eu/collection/eupl/eupl-text-eupl-12
 * @link      https://github.com/ConductionNL/thematiq
 *
 * @spec openspec/specs/per-group-theming/spec.md
 */

declare(strict_types=1);

namespace OCA\Thematiq\Tests\Unit\Controller;

use OCA\Thematiq\Controller\MyGroupsController;
use OCA\Thematiq\Service\DelegatedChoice;
use OCA\Thematiq\Service\DelegatedGroupThemingService;
use OCA\Thematiq\Service\Exception\DelegationRefusedException;
use OCA\Thematiq\Service\Exception\GroupThemingValidationException;
use OCA\Thematiq\Settings\GroupHouseStyle;
use OCP\AppFramework\Http;
use OCP\AppFramework\Http\Attribute\AuthorizedAdminSetting;
use OCP\IL10N;
use OCP\IRequest;
use OCP\IUser;
use OCP\IUserSession;
use PHPUnit\Framework\MockObject\MockObject;
use PHPUnit\Framework\TestCase;
use ReflectionMethod;

/**
 * Over a mocked delegation service and session.
 *
 * @spec openspec/specs/per-group-theming/spec.md
 */
final class MyGroupsControllerTest extends TestCase {

	/**
	 * The delegation service.
	 *
	 * @var DelegatedGroupThemingService&MockObject
	 */
	private DelegatedGroupThemingService&MockObject $delegation;

	/**
	 * The session.
	 *
	 * @var IUserSession&MockObject
	 */
	private IUserSession&MockObject $session;

	/**
	 * Fresh doubles per test, with a signed-in subadmin.
	 *
	 * @return void
	 */
	protected function setUp(): void {
		$this->delegation = $this->createMock(type: DelegatedGroupThemingService::class);
		$this->session = $this->createMock(type: IUserSession::class);

		$user = $this->createMock(type: IUser::class);
		$user->method('getUID')->willReturn('sub1');
		$this->session->method('getUser')->willReturn($user);
	}//end setUp()

	/**
	 * The controller under test.
	 *
	 * @return MyGroupsController
	 */
	private function controller(): MyGroupsController {
		$l10n = $this->createMock(type: IL10N::class);
		$l10n->method('t')->willReturnCallback(fn (string $text): string => 'T:' . $text);

		return new MyGroupsController(
			appName: 'thematiq',
			request: $this->createMock(type: IRequest::class),
			delegation: $this->delegation,
			userSession: $this->session,
			l10n: $l10n
		);
	}//end controller()

	/**
	 * The list answers the delegated groups of the signed-in user.
	 *
	 * @return void
	 */
	public function testIndexListsTheGroupsOfTheSignedInUser(): void {
		$groups = [['id' => 'staff', 'allowed' => ['zuiddrecht']]];
		$this->delegation->expects($this->once())
			->method('listForUser')
			->with('sub1')
			->willReturn($groups);

		$response = $this->controller()->index();

		$this->assertSame(expected: Http::STATUS_OK, actual: $response->getStatus());
		$this->assertSame(expected: ['groups' => $groups], actual: $response->getData());
	}//end testIndexListsTheGroupsOfTheSignedInUser()

	/**
	 * A valid choice is checked, stored and answered as the updated entry.
	 *
	 * @return void
	 */
	public function testUpdateStoresTheChoiceAndAnswersTheEntry(): void {
		$entry = ['id' => 'staff', 'tokenSet' => 'zuiddrecht'];
		$seen = [];
		$check = function (string $uid, DelegatedChoice $choice) use (&$seen): array {
			$seen[] = ['require', $uid, $choice->group, $choice->tokenSet];
			return [];
		};
		$this->delegation->expects($this->once())->method('requireDelegatedChoice')->willReturnCallback($check);
		$this->delegation->expects($this->once())
			->method('setDelegatedTokenSet')
			->willReturnCallback(
				function (string $uid, DelegatedChoice $choice) use (&$seen, $entry): array {
					$seen[] = ['set', $uid, $choice->group, $choice->tokenSet];
					return $entry;
				}
			);

		$response = $this->controller()->update(group: 'staff', tokenSet: 'zuiddrecht');

		$this->assertSame(expected: Http::STATUS_OK, actual: $response->getStatus());
		$this->assertSame(expected: $entry, actual: $response->getData());
		$this->assertSame(
			expected: [['require', 'sub1', 'staff', 'zuiddrecht'], ['set', 'sub1', 'staff', 'zuiddrecht']],
			actual: $seen,
			message: 'The choice is checked before it is stored, for the signed-in user.'
		);
	}//end testUpdateStoresTheChoiceAndAnswersTheEntry()

	/**
	 * A refused delegation answers 403 with the refusal, and stores nothing.
	 *
	 * @return void
	 */
	public function testUpdateAnswers403WhenTheDelegationIsRefused(): void {
		$this->delegation->method('requireDelegatedChoice')
			->willThrowException(new DelegationRefusedException(message: 'Not a subadmin of this group.'));
		$this->delegation->expects($this->never())->method('setDelegatedTokenSet');

		$response = $this->controller()->update(group: 'staff', tokenSet: 'zuiddrecht');

		$this->assertSame(expected: Http::STATUS_FORBIDDEN, actual: $response->getStatus());
		$this->assertSame(expected: ['error' => 'Not a subadmin of this group.'], actual: $response->getData());
	}//end testUpdateAnswers403WhenTheDelegationIsRefused()

	/**
	 * A mapping that refuses the choice answers a plain 422, not the administrator's reason.
	 *
	 * @return void
	 */
	public function testUpdateAnswersAPlain422WhenTheMappingRefusesTheChoice(): void {
		$this->delegation->method('requireDelegatedChoice')->willReturn([]);
		$this->delegation->method('setDelegatedTokenSet')
			->willThrowException(new GroupThemingValidationException(entry: [], reason: 'Internal mapping detail.'));

		$response = $this->controller()->update(group: 'staff', tokenSet: 'zuiddrecht');

		$this->assertSame(expected: Http::STATUS_UNPROCESSABLE_ENTITY, actual: $response->getStatus());
		$data = $response->getData();
		$this->assertStringStartsWith(prefix: 'T:The house style could not be saved.', string: $data['error']);
		$this->assertStringNotContainsString(needle: 'Internal mapping detail.', haystack: $data['error']);
	}//end testUpdateAnswersAPlain422WhenTheMappingRefusesTheChoice()

	/**
	 * An omitted set is passed on as the empty string.
	 *
	 * @return void
	 */
	public function testUpdateDefaultsTheTokenSetToAnEmptyString(): void {
		$tokenSets = [];
		$this->delegation->method('requireDelegatedChoice')->willReturnCallback(
			function (string $uid, DelegatedChoice $choice) use (&$tokenSets): array {
				$tokenSets[] = $choice->tokenSet;
				return [];
			}
		);
		$this->delegation->method('setDelegatedTokenSet')->willReturn(['id' => 'staff']);

		$this->controller()->update(group: 'staff');

		$this->assertSame(expected: [''], actual: $tokenSets);
	}//end testUpdateDefaultsTheTokenSetToAnEmptyString()

	/**
	 * Both endpoints need the delegated house-style setting.
	 *
	 * @return void
	 */
	public function testBothEndpointsNeedTheDelegatedSetting(): void {
		foreach (['index', 'update'] as $method) {
			$attributes = (new ReflectionMethod(MyGroupsController::class, $method))
				->getAttributes(AuthorizedAdminSetting::class);

			$this->assertCount(expectedCount: 1, haystack: $attributes, message: $method . ' carries the authorised-setting attribute.');
			$this->assertSame(
				expected: GroupHouseStyle::class,
				actual: $attributes[0]->newInstance()->getSettings(),
				message: $method . ' is gated on the delegated house-style setting.'
			);
		}
	}//end testBothEndpointsNeedTheDelegatedSetting()
}//end class
