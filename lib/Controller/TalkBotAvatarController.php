<?php

/**
 * List the Talk bots, and upload, remove and serve their avatars.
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
 * @spec openspec/changes/talk-bot-avatars/specs/talk-bot-avatars/spec.md#requirement-an-administrator-sets-an-avatar-per-talk-bot
 */

declare(strict_types=1);

namespace OCA\Thematiq\Controller;

use OCA\Thematiq\Service\Exception\AppBrandException;
use OCA\Thematiq\Service\TalkBotAvatarService;
use OCA\Thematiq\Settings\Admin;
use OCP\AppFramework\Controller;
use OCP\AppFramework\Http;
use OCP\AppFramework\Http\Attribute\AnonRateLimit;
use OCP\AppFramework\Http\Attribute\AuthorizedAdminSetting;
use OCP\AppFramework\Http\Attribute\NoCSRFRequired;
use OCP\AppFramework\Http\Attribute\PublicPage;
use OCP\AppFramework\Http\JSONResponse;
use OCP\AppFramework\Http\Response;
use OCP\IL10N;
use OCP\IRequest;

/**
 * The Talk bot avatars block (`/settings/talk-bot-avatars`, admin) and the avatars
 * (`/api/talk-bot-avatars/{urlHash}`, public, because guests in a public conversation see the bots).
 *
 * @spec openspec/changes/talk-bot-avatars/specs/talk-bot-avatars/spec.md#requirement-an-administrator-sets-an-avatar-per-talk-bot
 */
class TalkBotAvatarController extends Controller {

	use ImageResponseTrait;

	/**
	 * Constructor.
	 *
	 * @param string $appName The app name.
	 * @param IRequest $request The request.
	 * @param TalkBotAvatarService $avatars The bots and their avatars.
	 * @param IL10N $l10n The messages.
	 */
	public function __construct(
		string $appName,
		IRequest $request,
		private readonly TalkBotAvatarService $avatars,
		private readonly IL10N $l10n,
	) {
		parent::__construct(appName: $appName, request: $request);
	}//end __construct()

	/**
	 * Whether Talk is installed, and its bots with their avatars.
	 *
	 * @return JSONResponse `{talk, bots}`.
	 *
	 * @spec openspec/changes/talk-bot-avatars/specs/talk-bot-avatars/spec.md#requirement-an-administrator-sets-an-avatar-per-talk-bot
	 */
	#[AuthorizedAdminSetting(settings: Admin::class)]
	public function index(): JSONResponse {
		return new JSONResponse(['talk' => $this->avatars->isTalkEnabled(), 'bots' => $this->avatars->bots()]);
	}//end index()

	/**
	 * Store an uploaded avatar for a bot.
	 *
	 * @param string $urlHash The bot's `url_hash`.
	 *
	 * @return JSONResponse What was stored, or 400, 404, 413 or 422 with the reason.
	 *
	 * @spec openspec/changes/talk-bot-avatars/specs/talk-bot-avatars/spec.md#requirement-an-administrator-sets-an-avatar-per-talk-bot
	 */
	#[AuthorizedAdminSetting(settings: Admin::class)]
	public function upload(string $urlHash): JSONResponse {
		$file = $this->request->getUploadedFile('file');
		if (empty($file) === true || isset($file['tmp_name']) === false || ($file['error'] ?? 0) !== 0) {
			return new JSONResponse(['error' => $this->l10n->t('No file uploaded.')], Http::STATUS_BAD_REQUEST);
		}

		try {
			$bytes = (string)file_get_contents($file['tmp_name']);
			return new JSONResponse($this->avatars->store(urlHash: $urlHash, bytes: $bytes, name: (string)($file['name'] ?? '')));
		} catch (AppBrandException $e) {
			return $this->refused(exception: $e);
		}
	}//end upload()

	/**
	 * Remove a bot's avatar, so Talk draws its own icon again.
	 *
	 * @param string $urlHash The bot's `url_hash`.
	 *
	 * @return JSONResponse `{removed: urlHash}`, or 404.
	 *
	 * @spec openspec/changes/talk-bot-avatars/specs/talk-bot-avatars/spec.md#requirement-an-administrator-sets-an-avatar-per-talk-bot
	 */
	#[AuthorizedAdminSetting(settings: Admin::class)]
	public function remove(string $urlHash): JSONResponse {
		try {
			$this->avatars->remove(urlHash: $urlHash);
		} catch (AppBrandException $e) {
			return $this->refused(exception: $e);
		}

		return new JSONResponse(['removed' => $urlHash]);
	}//end remove()

	/**
	 * Serve a bot's avatar to anyone: guests in a public conversation see the bots too.
	 * An instance-wide image, the same for every visitor.
	 *
	 * @param string $urlHash The bot's `url_hash`.
	 *
	 * @return Response The image, or 404.
	 *
	 * @no-admin-idor-exempt an instance-wide bot image, the same for every visitor; no per-user object
	 *
	 * @spec openspec/changes/talk-bot-avatars/specs/talk-bot-avatars/spec.md#requirement-the-avatars-load-only-where-they-are-used
	 */
	#[PublicPage]
	#[NoCSRFRequired]
	#[AnonRateLimit(limit: 480, period: 60)]
	public function show(string $urlHash): Response {
		return $this->imageResponse(image: $this->avatars->read(urlHash: $urlHash), cacheControl: 'public, max-age=86400');
	}//end show()

	/**
	 * The response for a refused avatar.
	 *
	 * @param AppBrandException $exception The refusal.
	 *
	 * @return JSONResponse The error with its status.
	 */
	private function refused(AppBrandException $exception): JSONResponse {
		$messages = [
			AppBrandException::BAD_IMAGE => $this->l10n->t('Upload a PNG, JPEG or WebP image, or an SVG without script.'),
			AppBrandException::TOO_LARGE => $this->l10n->t('The image is larger than 1 MB.'),
			TalkBotAvatarService::UNKNOWN_BOT => $this->l10n->t('This bot is not installed in Talk.'),
		];

		return new JSONResponse(
			['error' => ($messages[$exception->reason] ?? $exception->reason), 'reason' => $exception->reason],
			$exception->getCode()
		);
	}//end refused()
}//end class
