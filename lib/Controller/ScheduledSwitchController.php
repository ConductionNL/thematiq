<?php

/**
 * Thematiq Scheduled Switch Controller.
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
 * @spec openspec/specs/scheduled-switch/spec.md
 */

declare(strict_types=1);

namespace OCA\Thematiq\Controller;

use OCA\Thematiq\Kernel\Contracts\AdminSetting;
use OCA\Thematiq\Service\Exception\RestrictedSetNotConfirmedException;
use OCA\Thematiq\Service\Exception\ScheduledSwitchException;
use OCA\Thematiq\Service\Exception\ScheduledSwitchNotFoundException;
use OCA\Thematiq\Service\ScheduledSwitchService;
use OCA\Thematiq\Service\SwitchPlan;
use OCA\Thematiq\Service\SwitchWindow;
use OCP\AppFramework\Controller;
use OCP\AppFramework\Http\Attribute\AuthorizedAdminSetting;
use OCP\AppFramework\Http\JSONResponse;
use OCP\IRequest;
use OCP\IUserSession;

/**
 * List, plan and cancel planned token set switches. Every endpoint is
 * admin-only; Nextcloud's middleware answers 403 to anyone else.
 *
 * A controller of its own rather than more methods on SettingsController,
 * which is already at the coupling limit.
 *
 * @spec openspec/specs/scheduled-switch/spec.md
 */
class ScheduledSwitchController extends Controller {

	/**
	 * Constructor.
	 *
	 * @param string $appName The app name.
	 * @param IRequest $request The request.
	 * @param ScheduledSwitchService $service The planner.
	 * @param IUserSession $userSession The signed-in administrator.
	 */
	public function __construct(
		string $appName,
		IRequest $request,
		private readonly ScheduledSwitchService $service,
		private readonly IUserSession $userSession,
	) {
		parent::__construct(appName: $appName, request: $request);
	}//end __construct()

	/**
	 * The planned switches and the status block.
	 *
	 * @return JSONResponse `{switches, status}`.
	 *
	 * @spec openspec/specs/scheduled-switch/spec.md#requirement-the-page-warns-when-switches-may-run-late
	 */
	#[AuthorizedAdminSetting(AdminSetting::CLASS_NAME)]
	public function index(): JSONResponse {
		return new JSONResponse(['switches' => $this->service->list(), 'status' => $this->service->getStatus()]);
	}//end index()

	/**
	 * Plan a switch.
	 *
	 * @param string $tokenSet The set to switch to.
	 * @param string $startAt The start, ISO 8601 with an offset.
	 * @param string|null $endAt The optional end; empty means none.
	 *
	 * @return JSONResponse 201 `{switch}`, or 400 `{error, field}` with the reason and the field it is about.
	 *
	 * @spec openspec/specs/scheduled-switch/spec.md#requirement-an-administrator-plans-a-switch
	 */
	#[AuthorizedAdminSetting(AdminSetting::CLASS_NAME)]
	public function create(string $tokenSet, string $startAt, ?string $endAt = null): JSONResponse {
		if ($endAt === '') {
			$endAt = null;
		}

		$plan = new SwitchPlan(tokenSet: $tokenSet, window: new SwitchWindow(startAt: $startAt, endAt: $endAt));
		try {
			$entry = $this->service->create(plan: $plan, createdBy: $this->currentUid());
		} catch (RestrictedSetNotConfirmedException $e) {
			// The same answer as every other path that applies a set.
			return new JSONResponse(['error' => RestrictedSetNotConfirmedException::ERROR, 'tokenSet' => $e->getTokenSetId()], 403);
		} catch (ScheduledSwitchException $e) {
			return new JSONResponse(['error' => $e->getMessage(), 'field' => $e->getField()], 400);
		}

		return new JSONResponse(['switch' => $entry], 201);
	}//end create()

	/**
	 * The uid of the administrator making the request, '' when nobody is logged in.
	 *
	 * @return string The uid.
	 */
	private function currentUid(): string {
		$user = $this->userSession->getUser();
		if ($user === null) {
			return '';
		}

		return $user->getUID();
	}//end currentUid()

	/**
	 * Cancel a switch; a running one switches back at once.
	 *
	 * @param string $id The switch id.
	 *
	 * @return JSONResponse 200, 404 when it does not exist, 400 when it cannot switch back.
	 *
	 * @spec openspec/specs/scheduled-switch/spec.md#requirement-an-administrator-cancels-a-planned-switch
	 */
	#[AuthorizedAdminSetting(AdminSetting::CLASS_NAME)]
	public function cancel(string $id): JSONResponse {
		try {
			$this->service->cancel(id: $id);
		} catch (ScheduledSwitchNotFoundException $e) {
			return new JSONResponse(['error' => $e->getMessage()], 404);
		} catch (ScheduledSwitchException $e) {
			return new JSONResponse(['error' => $e->getMessage()], 400);
		}

		return new JSONResponse(['status' => 'ok']);
	}//end cancel()
}//end class
