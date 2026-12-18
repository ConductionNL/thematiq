<?php

/**
 * Thematiq controller: the number of unread notifications on the bell.
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V.
 *
 * @category  Controller
 * @package   OCA\Thematiq
 * @author    Conduction <info@conduction.nl>
 * @copyright 2026 Conduction B.V.
 * @license   EUPL-1.2 https://joinup.ec.europa.eu/collection/eupl/eupl-text-eupl-12
 * @link      https://github.com/ConductionNL/thematiq
 *
 * @spec openspec/specs/workplace-layout/spec.md#requirement-a-set-may-show-the-number-of-unread-notifications-on-the-bell
 */

declare(strict_types=1);

namespace OCA\Thematiq\Controller;

use OCP\AppFramework\Controller;
use OCP\AppFramework\Http\Attribute\NoAdminRequired;
use OCP\AppFramework\Http\JSONResponse;
use OCP\IRequest;
use OCP\IUserSession;
use OCP\Notification\IManager;

/**
 * `GET /api/bell-count`: how many notifications the signed-in person has.
 *
 * The notifications app's list answers at most 25 items, so js/header-bell.js
 * cannot count past 25 from it; this asks Nextcloud's notification manager for
 * the count instead.
 *
 * @spec openspec/specs/workplace-layout/spec.md#requirement-a-set-may-show-the-number-of-unread-notifications-on-the-bell
 */
class BellCountController extends Controller {

	/**
	 * Constructor.
	 *
	 * @param string       $appName       The app name.
	 * @param IRequest     $request       The request.
	 * @param IManager     $notifications Nextcloud's notification manager.
	 * @param IUserSession $userSession   The signed-in person.
	 */
	public function __construct(
		string $appName,
		IRequest $request,
		private readonly IManager $notifications,
		private readonly IUserSession $userSession,
	) {
		parent::__construct(appName: $appName, request: $request);
	}//end __construct()

	/**
	 * The signed-in person's own number of notifications. No session, no answer:
	 * the route has no public-page attribute, so Nextcloud refuses anonymous calls.
	 *
	 * @return JSONResponse `{count: int}`; 0 without a notifications app.
	 *
	 * @no-admin-idor-exempt counts only the caller's own notifications; the request names no object
	 *
	 * @spec openspec/specs/workplace-layout/spec.md#requirement-a-set-may-show-the-number-of-unread-notifications-on-the-bell
	 */
	#[NoAdminRequired]
	public function show(): JSONResponse {
		$user = $this->userSession->getUser();
		if ($user === null || $this->notifications->hasNotifiers() === false) {
			return new JSONResponse(['count' => 0]);
		}

		$filter = $this->notifications->createNotification();
		$filter->setUser($user->getUID());

		return new JSONResponse(['count' => max(0, $this->notifications->getCount($filter))]);
	}//end show()
}//end class
