<?php

/**
 * The "Search and Ask AI" block of the Theming page.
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
 * @spec openspec/changes/search-ask-assistant/specs/header-search-ask/spec.md
 */

declare(strict_types=1);

namespace OCA\Thematiq\Controller;

use InvalidArgumentException;
use OCA\Thematiq\Kernel\Contracts\AdminSetting;
use OCA\Thematiq\Service\HeaderSearchService;
use OCP\AppFramework\Controller;
use OCP\AppFramework\Http;
use OCP\AppFramework\Http\Attribute\AuthorizedAdminSetting;
use OCP\AppFramework\Http\JSONResponse;
use OCP\IL10N;
use OCP\IRequest;
use OCP\IUserSession;

/**
 * `GET` and `POST /settings/header-search` for administrators.
 *
 * @spec openspec/changes/search-ask-assistant/specs/header-search-ask/spec.md
 */
class HeaderSearchController extends Controller {

	/**
	 * Constructor.
	 *
	 * @param string $appName The app name.
	 * @param IRequest $request The request.
	 * @param HeaderSearchService $search The search panel service.
	 * @param IUserSession $userSession The administrator's session.
	 * @param IL10N $l10n Translations in the administrator's language.
	 */
	public function __construct(
		string $appName,
		IRequest $request,
		private readonly HeaderSearchService $search,
		private readonly IUserSession $userSession,
		private readonly IL10N $l10n,
	) {
		parent::__construct(appName: $appName, request: $request);
	}//end __construct()

	/**
	 * The settings for the "Search and Ask AI" block.
	 *
	 * @return JSONResponse The settings.
	 *
	 * @spec openspec/changes/search-ask-assistant/specs/header-search-ask/spec.md
	 */
	#[AuthorizedAdminSetting(AdminSetting::CLASS_NAME)]
	public function settings(): JSONResponse {
		return new JSONResponse($this->search->settings(adminId: $this->adminId()));
	}//end settings()

	/**
	 * Save the switches and the suggested questions.
	 *
	 * @param bool $enabled Whether the search panel is on.
	 * @param bool $ask Whether Ask AI is offered.
	 * @param array<string, mixed> $suggestions The questions per language code.
	 *
	 * @return JSONResponse The saved settings, or 422 with the reason.
	 *
	 * @spec openspec/changes/search-ask-assistant/specs/header-search-ask/spec.md
	 *
	 * @SuppressWarnings(PHPMD.BooleanArgumentFlag) - the toggle values from the form.
	 */
	#[AuthorizedAdminSetting(AdminSetting::CLASS_NAME)]
	public function save(bool $enabled = false, bool $ask = false, array $suggestions = []): JSONResponse {
		try {
			$settings = $this->search->save(enabled: $enabled, ask: $ask, suggestions: $suggestions, adminId: $this->adminId());
		} catch (InvalidArgumentException) {
			return new JSONResponse(
				['error' => $this->l10n->t('Install Context Chat and an AI provider to offer Ask AI.')],
				Http::STATUS_UNPROCESSABLE_ENTITY
			);
		}

		return new JSONResponse($settings);
	}//end save()

	/**
	 * The signed-in administrator's id.
	 *
	 * @return string|null The id, null without a session.
	 */
	private function adminId(): ?string {
		return $this->userSession->getUser()?->getUID();
	}//end adminId()
}//end class
