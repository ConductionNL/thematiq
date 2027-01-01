<?php

/**
 * The signed-in person's pinned apps in the top bar.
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
 */

declare(strict_types=1);

namespace OCA\Thematiq\Controller;

use InvalidArgumentException;
use OCA\Thematiq\Service\AppMenuKeys;
use OCA\Thematiq\Service\AppMenuPins;
use OCA\Thematiq\Service\AppMenuPolicy;
use OCA\Thematiq\Service\AppMenuSettings;
use OCA\Thematiq\Service\AppMenuSharedPins;
use OCP\AppFramework\Controller;
use OCP\AppFramework\Http;
use OCP\AppFramework\Http\Attribute\NoAdminRequired;
use OCP\AppFramework\Http\JSONResponse;
use OCP\IRequest;
use OCP\IUserSession;

/**
 * Save the pinned apps of the signed-in user. The route takes no user id: a person writes only
 * their own value, and only entries they can see.
 *
 * @spec openspec/specs/apps-menu-pins/spec.md#requirement-pins-are-stored-for-the-person-on-the-server
 */
class AppMenuPinsController extends Controller {

	/**
	 * Constructor.
	 *
	 * @param string $appName The app name.
	 * @param IRequest $request The request.
	 * @param AppMenuPins $pins Reads and saves the pins.
	 * @param AppMenuKeys $keys The entries the user can see.
	 * @param IUserSession $userSession The signed-in user.
	 * @param AppMenuSettings|null $settings Applies the personal policy of the pins.
	 * @param AppMenuSharedPins|null $shared Keeps the pins and the person's bar in OpenProject the same.
	 */
	public function __construct(
		string $appName,
		IRequest $request,
		private readonly AppMenuPins $pins,
		private readonly AppMenuKeys $keys,
		private readonly IUserSession $userSession,
		private readonly ?AppMenuSettings $settings = null,
		private readonly ?AppMenuSharedPins $shared = null,
	) {
		parent::__construct(appName: $appName, request: $request);
	}//end __construct()

	/**
	 * Store the pins. Keys that may not be stored are dropped; an empty list removes them.
	 *
	 * @param array<mixed> $pins The entry keys, first to last.
	 *
	 * @return JSONResponse `{pins}` as the menu shows them, 403 when the administrator fixed the pins, or 401 without a signed-in user.
	 *
	 * @spec openspec/specs/apps-menu-pins/spec.md#requirement-pins-are-stored-for-the-person-on-the-server
	 * @spec openspec/changes/apps-menu-personal-policy/specs/apps-menu-settings/spec.md#requirement-a-fixed-key-applies-the-administrators-value-to-everyone-req-tqpp-002
	 * @spec openspec/changes/apps-menu-personal-policy/specs/apps-menu-settings/spec.md#requirement-an-additive-list-keeps-the-administrators-entries-req-tqpp-003
	 */
	#[NoAdminRequired]
	public function save(array $pins = []): JSONResponse {
		$user = $this->userSession->getUser();
		if ($user === null) {
			return new JSONResponse(['pins' => []], Http::STATUS_UNAUTHORIZED);
		}

		$uid = $user->getUID();
		$policy = ($this->settings?->policy()->policyOf(key: 'pinned') ?? AppMenuPolicy::FREE);
		if ($policy === AppMenuPolicy::FIXED) {
			return $this->fixedResponse(uid: $uid);
		}

		if ($this->settings !== null && $policy === AppMenuPolicy::ADDITIVE) {
			return $this->saveAdditive(uid: $uid, pins: $pins);
		}

		return $this->saveFree(uid: $uid, pins: $pins);
	}//end save()

	/**
	 * Save the pins of a person who is free to pin, and make the bar in OpenProject the same.
	 *
	 * @param string $uid The person.
	 * @param array<int, string> $pins The pins sent.
	 *
	 * @return JSONResponse `{pins}`: what OpenProject sent back, or else what was stored.
	 *
	 * @spec openspec/specs/apps-menu-pins/spec.md#requirement-the-pins-and-the-bar-in-openproject-are-the-same
	 */
	private function saveFree(string $uid, array $pins): JSONResponse {
		$stored = $this->pins->save(userId: $uid, keys: $pins, known: $this->keys->known(userId: $uid));

		return new JSONResponse(['pins' => ($this->shared?->syncNow(userId: $uid) ?? $stored)]);
	}//end saveFree()

	/**
	 * Fetch what changed in the person's bar in OpenProject since the last time.
	 *
	 * @return JSONResponse `{pins}`: the pins when they changed, else null. 401 without a signed-in user.
	 *
	 * @spec openspec/specs/apps-menu-pins/spec.md#requirement-the-pins-and-the-bar-in-openproject-are-the-same
	 */
	#[NoAdminRequired]
	public function sync(): JSONResponse {
		$user = $this->userSession->getUser();
		if ($user === null) {
			return new JSONResponse(['pins' => null], Http::STATUS_UNAUTHORIZED);
		}

		return new JSONResponse(['pins' => $this->shared?->sync(userId: $user->getUID())]);
	}//end sync()

	/**
	 * The refusal for pins the administrator fixed.
	 *
	 * @param string $uid The signed-in user's id.
	 *
	 * @return JSONResponse The effective pins and 403.
	 */
	private function fixedResponse(string $uid): JSONResponse {
		return new JSONResponse(['pins' => $this->settings?->effective(userId: $uid)['pinned'], 'error' => 'fixed'], Http::STATUS_FORBIDDEN);
	}//end fixedResponse()

	/**
	 * Store the person's own pins on top of the administrator's.
	 *
	 * @param string $uid The signed-in user's id.
	 * @param array<mixed> $pins The entry keys, first to last.
	 *
	 * @return JSONResponse The effective pins, or 400 when they are invalid.
	 */
	private function saveAdditive(string $uid, array $pins): JSONResponse {
		try {
			$this->settings?->saveOverrides(userId: $uid, values: ['pinned' => $pins], known: $this->keys->known(userId: $uid));
		} catch (InvalidArgumentException) {
			return new JSONResponse(['pins' => [], 'error' => 'invalid'], Http::STATUS_BAD_REQUEST);
		}

		return new JSONResponse(['pins' => $this->settings?->effective(userId: $uid)['pinned']]);
	}//end saveAdditive()
}//end class
