<?php

/**
 * Thematiq controller: the dark version of the logo.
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
 * @spec openspec/specs/admin-settings/spec.md#requirement-the-dark-version-of-the-logo-is-a-choice-req-aset-109
 */

declare(strict_types=1);

namespace OCA\Thematiq\Controller;

use OCA\Thematiq\Service\DarkLogoService;
use OCA\Thematiq\Settings\Admin;
use OCP\AppFramework\Controller;
use OCP\AppFramework\Http;
use OCP\AppFramework\Http\Attribute\AnonRateLimit;
use OCP\AppFramework\Http\Attribute\AuthorizedAdminSetting;
use OCP\AppFramework\Http\Attribute\NoCSRFRequired;
use OCP\AppFramework\Http\Attribute\PublicPage;
use OCP\AppFramework\Http\DataDisplayResponse;
use OCP\AppFramework\Http\JSONResponse;
use OCP\AppFramework\Http\Response;
use OCP\IL10N;
use OCP\IRequest;
use RuntimeException;

/**
 * Administrators save the choice (`POST /settings/dark-logo`) and upload their own file
 * (`POST /settings/dark-logo/file`); everyone reads that file (`GET /api/dark-logo`), because the
 * login page shows it in dark mode.
 *
 * @spec openspec/specs/admin-settings/spec.md#requirement-the-dark-version-of-the-logo-is-a-choice-req-aset-109
 */
class DarkLogoController extends Controller {

	/**
	 * Constructor.
	 *
	 * @param string $appName The app name.
	 * @param IRequest $request The request.
	 * @param DarkLogoService $darkLogo The choice and the own file.
	 * @param IL10N $l10n Translations.
	 */
	public function __construct(
		string $appName,
		IRequest $request,
		private readonly DarkLogoService $darkLogo,
		private readonly IL10N $l10n,
	) {
		parent::__construct(appName: $appName, request: $request);
	}//end __construct()

	/**
	 * The own dark logo, for everyone.
	 *
	 * @return Response The image, or 404.
	 *
	 * @no-admin-idor-exempt the one instance-wide dark logo, the same for every visitor; no object reference
	 *
	 * @spec openspec/specs/admin-settings/spec.md#requirement-the-dark-version-of-the-logo-is-a-choice-req-aset-109
	 */
	#[PublicPage]
	#[NoCSRFRequired]
	#[AnonRateLimit(limit: 480, period: 60)]
	public function asset(): Response {
		$file = $this->darkLogo->read();
		if ($file === null) {
			return new Response(Http::STATUS_NOT_FOUND);
		}

		$response = new DataDisplayResponse($file['bytes'], Http::STATUS_OK, ['Content-Type' => $file['mime']]);
		$response->addHeader('X-Content-Type-Options', 'nosniff');
		$response->addHeader('Content-Security-Policy', "default-src 'none'; style-src 'unsafe-inline'; img-src data:");
		$response->addHeader('Cache-Control', 'public, max-age=86400');

		return $response;
	}//end asset()

	/**
	 * Save the choice.
	 *
	 * @param string $mode `set`, `same` or `custom`.
	 *
	 * @return JSONResponse The choice, or 409 or 422 with the reason.
	 *
	 * @spec openspec/specs/admin-settings/spec.md#requirement-the-dark-version-of-the-logo-is-a-choice-req-aset-109
	 */
	#[AuthorizedAdminSetting(Admin::class)]
	public function save(string $mode = ''): JSONResponse {
		try {
			$this->darkLogo->setMode(mode: $mode);
		} catch (RuntimeException $e) {
			$status = Http::STATUS_UNPROCESSABLE_ENTITY;
			$error = $this->l10n->t('Choose one of the three logos.');
			if ($e->getCode() === Http::STATUS_CONFLICT) {
				$status = Http::STATUS_CONFLICT;
				$error = $this->l10n->t('Choose a file first.');
			}

			return new JSONResponse(['error' => $error], $status);
		}

		return $this->state();
	}//end save()

	/**
	 * Upload the own file. It is kept, not yet chosen: Save chooses it.
	 *
	 * @return JSONResponse The choice, or 400, 413 or 422 with the reason.
	 *
	 * @spec openspec/specs/admin-settings/spec.md#requirement-the-dark-version-of-the-logo-is-a-choice-req-aset-109
	 */
	#[AuthorizedAdminSetting(Admin::class)]
	public function upload(): JSONResponse {
		$file = $this->request->getUploadedFile('file');
		if ($this->hasUpload(file: $file) === false) {
			return new JSONResponse(['error' => $this->l10n->t('No file uploaded.')], Http::STATUS_BAD_REQUEST);
		}

		try {
			$this->darkLogo->store(bytes: (string)file_get_contents($file['tmp_name']), name: (string)($file['name'] ?? ''));
		} catch (RuntimeException $e) {
			if ($e->getCode() === Http::STATUS_REQUEST_ENTITY_TOO_LARGE) {
				return new JSONResponse(['error' => $this->l10n->t('The file is larger than 2 MB.')], Http::STATUS_REQUEST_ENTITY_TOO_LARGE);
			}

			return new JSONResponse(['error' => $this->l10n->t('Upload an SVG or PNG; an SVG may not contain script.')], Http::STATUS_UNPROCESSABLE_ENTITY);
		}

		return $this->state();
	}//end upload()

	/**
	 * Whether the request carries a usable uploaded file.
	 *
	 * @param mixed $file The uploaded file entry.
	 *
	 * @return bool True when it has a temporary file and no upload error.
	 */
	private function hasUpload(mixed $file): bool {
		return (empty($file) === false && isset($file['tmp_name']) === true && ($file['error'] ?? 0) === 0);
	}//end hasUpload()

	/**
	 * The saved choice and the own file's metadata.
	 *
	 * @return JSONResponse The state.
	 */
	private function state(): JSONResponse {
		return new JSONResponse(['status' => 'ok', 'mode' => $this->darkLogo->getMode(), 'asset' => $this->darkLogo->getAsset()]);
	}//end state()
}//end class
