<?php

/**
 * The bell's number: counted by Nextcloud's notification manager, never capped.
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V.
 *
 * @category Test
 * @package  OCA\Thematiq\Tests\Unit\Controller
 * @author   Conduction <info@conduction.nl>
 * @license  EUPL-1.2 https://joinup.ec.europa.eu/collection/eupl/eupl-text-eupl-12
 * @link     https://github.com/ConductionNL/thematiq
 *
 * @spec openspec/specs/workplace-layout/spec.md#requirement-a-set-may-show-the-number-of-unread-notifications-on-the-bell
 */

declare(strict_types=1);

namespace OCA\Thematiq\Tests\Unit\Controller;

use OCA\Thematiq\Controller\BellCountController;
use OCP\IRequest;
use OCP\IUser;
use OCP\IUserSession;
use OCP\Notification\IManager;
use OCP\Notification\INotification;
use PHPUnit\Framework\TestCase;

/**
 * BellCountController::show().
 */
class BellCountControllerTest extends TestCase {

	/**
	 * The controller for a session (or none) and a manager answering $count.
	 *
	 * @param string|null $uid       The signed-in uid, null for none.
	 * @param int         $count     What the manager counts.
	 * @param bool        $notifiers Whether a notifications app is there.
	 * @param array       $asked     Receives the uid the filter was set to.
	 *
	 * @return BellCountController The controller.
	 */
	private function controller(?string $uid, int $count, bool $notifiers, array &$asked): BellCountController {
		$session = $this->createMock(originalClassName: IUserSession::class);
		$user    = null;
		if ($uid !== null) {
			$user = $this->createMock(originalClassName: IUser::class);
			$user->method('getUID')->willReturn($uid);
		}

		$session->method('getUser')->willReturn($user);

		$filter = $this->createMock(originalClassName: INotification::class);
		$filter->method('setUser')->willReturnCallback(
			function (string $who) use ($filter, &$asked): INotification {
				$asked[] = $who;
				return $filter;
			}
		);

		$manager = $this->createMock(originalClassName: IManager::class);
		$manager->method('hasNotifiers')->willReturn($notifiers);
		$manager->method('createNotification')->willReturn($filter);
		$manager->method('getCount')->willReturn($count);

		return new BellCountController(
			appName: 'thematiq',
			request: $this->createMock(originalClassName: IRequest::class),
			notifications: $manager,
			userSession: $session
		);
	}//end controller()

	/**
	 * 120 notifications answer 120, asked for the signed-in person only.
	 *
	 * @return void
	 */
	public function testCountsPastTheListsTwentyFive(): void {
		$asked = [];
		$answer = $this->controller(uid: 'fenna', count: 120, notifiers: true, asked: $asked)->show()->getData();
		$this->assertSame(expected: ['count' => 120], actual: $answer);
		$this->assertSame(expected: ['fenna'], actual: $asked);
	}//end testCountsPastTheListsTwentyFive()

	/**
	 * Without a notifications app nothing is asked and the answer is 0.
	 *
	 * @return void
	 */
	public function testNoNotificationsAppCountsNothing(): void {
		$asked = [];
		$this->assertSame(expected: ['count' => 0], actual: $this->controller(uid: 'fenna', count: 7, notifiers: false, asked: $asked)->show()->getData());
		$this->assertSame(expected: [], actual: $asked);
	}//end testNoNotificationsAppCountsNothing()

	/**
	 * Without a session nothing is asked and the answer is 0.
	 *
	 * @return void
	 */
	public function testNoSessionCountsNothing(): void {
		$asked = [];
		$this->assertSame(expected: ['count' => 0], actual: $this->controller(uid: null, count: 7, notifiers: true, asked: $asked)->show()->getData());
		$this->assertSame(expected: [], actual: $asked);
	}//end testNoSessionCountsNothing()
}//end class
