<?php

/**
 * NL Design Font Controller.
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
 * @spec openspec/specs/custom-fonts/spec.md
 */

declare(strict_types=1);

namespace OCA\Thematiq\Controller;

use OCA\Thematiq\Kernel\Contracts\AdminSetting;
use OCA\Thematiq\Service\Exception\FontFormatException;
use OCA\Thematiq\Service\FontLabel;
use OCA\Thematiq\Service\FontService;
use OCA\Thematiq\Service\FontUpload;
use OCA\Thematiq\Service\FontValidator;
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
use Psr\Log\LoggerInterface;
use RuntimeException;

/**
 * Font upload lifecycle (admin-only) plus the deliberately public serving
 * routes CSS `url()` font loads depend on.
 *
 * `upload()`, `list()` and `delete()` mirror {@see CustomTokenSetController}:
 * admin-only via AuthorizedAdminSetting, CSRF-protected (no
 * NoCSRFRequired). `serve()` and `css()` are the exception: a CSS `url()`
 * font load carries no CSRF token and no session guarantee, and MUST work
 * on the pre-login page before any session exists, so both are annotated
 * `#[PublicPage]` + `#[NoCSRFRequired]` — a deliberate public surface
 * serving admin-curated binaries addressed by opaque manifest id, not a
 * data leak (route-auth + semantic-auth gate rationale, documented again at
 * each method below).
 *
 * @SuppressWarnings(PHPMD.CouplingBetweenObjects) - PHPMD 3 counts the route attributes
 *   (PublicPage, NoCSRFRequired, AnonRateLimit, AuthorizedAdminSetting and Admin) as
 *   dependencies; the controller's own collaborators are its services and the response types.
 *
 * @spec openspec/specs/custom-fonts/spec.md
 */
class FontController extends Controller {
	use ErrorStatusTrait;

	/**
	 * The font storage/lifecycle service.
	 *
	 * @var FontService
	 */
	private FontService $service;

	/**
	 * The localization service.
	 *
	 * @var IL10N
	 */
	private IL10N $l;

	/**
	 * Constructor.
	 *
	 * @param string $appName The app name.
	 * @param IRequest $request The request object.
	 * @param FontService $service The font storage/lifecycle service.
	 * @param IL10N $l The localization service.
	 * @param LoggerInterface $logger Logs why an upload was refused.
	 */
	public function __construct(
		string $appName,
		IRequest $request,
		FontService $service,
		IL10N $l,
		private readonly LoggerInterface $logger,
	) {
		parent::__construct(appName: $appName, request: $request);
		$this->service = $service;
		$this->l = $l;
	}//end __construct()

	/**
	 * Upload a custom font.
	 *
	 * Accepts a multipart upload with a `font` file field, a `name` field
	 * (display name), and a `role` field (`body`|`heading`). The file is
	 * validated (WOFF2 magic bytes, 2 MB cap, per-instance cap of 20) and
	 * stored; validator failures are mapped to their HTTP status.
	 *
	 * @return JSONResponse `{ id }` on success, or `{ error }` with the
	 *                      mapped status (400 no file/unreadable, 413 oversize, 422 bad
	 *                      name/role/content, 409 collision or cap reached).
	 *
	 * @spec openspec/specs/custom-fonts/spec.md
	 */
	#[AuthorizedAdminSetting(AdminSetting::CLASS_NAME)]
	public function upload(): JSONResponse {
		$label = new FontLabel(name: trim((string)$this->request->getParam('name', '')), role: trim((string)$this->request->getParam('role', 'body')));

		$file = $this->request->getUploadedFile(key: 'font');
		$refusal = $this->uploadRefusal(file: $file);
		if ($refusal !== null) {
			return $refusal;
		}

		$bytes = file_get_contents($file['tmp_name']);
		if ($bytes === false) {
			return new JSONResponse(['error' => $this->l->t('Could not read the uploaded file.')], 400);
		}

		return $this->storeFont(label: $label, upload: new FontUpload(bytes: $bytes, reportedSize: (int)($file['size'] ?? strlen($bytes))));
	}//end upload()

	/**
	 * Refuse an upload without a file, or one over the size limit.
	 *
	 * @param mixed $file The uploaded file's entry.
	 *
	 * @return JSONResponse|null The 400 or 413 response, or null when the file may be read.
	 */
	private function uploadRefusal(mixed $file): ?JSONResponse {
		if (empty($file) === true || isset($file['tmp_name']) === false) {
			return new JSONResponse(['error' => $this->l->t('No font file uploaded.')], 400);
		}

		if (($file['size'] ?? 0) > FontValidator::MAX_SIZE) {
			return new JSONResponse(['error' => $this->l->t('Font file exceeds the 2 MB size limit.')], 413);
		}

		return null;
	}//end uploadRefusal()

	/**
	 * Store the uploaded font and answer with its id, or with the service's refusal.
	 *
	 * @param FontLabel $label The display name and role.
	 * @param FontUpload $upload The bytes and the reported size.
	 *
	 * @return JSONResponse The id, or the error with the service's status.
	 */
	private function storeFont(FontLabel $label, FontUpload $upload): JSONResponse {
		try {
			$result = $this->service->store(displayName: $label->name, role: $label->role, bytes: $upload->bytes, reportedSize: $upload->reportedSize);
		} catch (FontFormatException $e) {
			$this->logger->info($e->getMessage(), ['app' => 'thematiq']);
			return new JSONResponse(['error' => $this->l->t('This file is not a WOFF2 font. Convert the font to WOFF2 and try again.')], 422);
		} catch (RuntimeException $e) {
			return new JSONResponse(['error' => $e->getMessage()], $this->errorStatus(exception: $e, fallback: 500));
		}

		return new JSONResponse(['id' => $result['id']]);
	}//end storeFont()

	/**
	 * List stored fonts with their metadata.
	 *
	 * @return JSONResponse `{ fonts: [...] }`.
	 *
	 * @spec openspec/specs/custom-fonts/spec.md
	 */
	#[AuthorizedAdminSetting(AdminSetting::CLASS_NAME)]
	public function list(): JSONResponse {
		return new JSONResponse(['fonts' => $this->service->list()]);
	}//end list()

	/**
	 * List the approved font library: the fonts the app bundles, each with its
	 * licence and the roles it is assigned to.
	 *
	 * @return JSONResponse `{library: [{name, licence, roles}]}`.
	 *
	 * @spec openspec/specs/custom-fonts/spec.md#requirement-an-administrator-picks-a-font-from-an-approved-library
	 */
	#[AuthorizedAdminSetting(AdminSetting::CLASS_NAME)]
	public function library(): JSONResponse {
		return new JSONResponse(['library' => $this->service->library()]);
	}//end library()

	/**
	 * Assign a font from the approved library to the body or heading role.
	 *
	 * Takes the family name (`name`) and the role (`role`) from the request;
	 * no file is uploaded.
	 *
	 * @return JSONResponse `{status: ok}`, or `{error}` with 404 for a font the
	 *                      library does not hold and 422 for an unknown role.
	 *
	 * @spec openspec/specs/custom-fonts/spec.md#requirement-an-administrator-picks-a-font-from-an-approved-library
	 */
	#[AuthorizedAdminSetting(AdminSetting::CLASS_NAME)]
	public function assignLibrary(): JSONResponse {
		$name = trim((string)$this->request->getParam('name', ''));
		$role = trim((string)$this->request->getParam('role', ''));

		try {
			$this->service->assignLibraryFont(name: $name, role: $role);
		} catch (RuntimeException $e) {
			return new JSONResponse(['error' => $e->getMessage()], $this->errorStatus(exception: $e, fallback: 500));
		}

		return new JSONResponse(['status' => 'ok']);
	}//end assignLibrary()

	/**
	 * Stop using a library font for a role.
	 *
	 * @param string $role `body` or `heading`.
	 *
	 * @return JSONResponse `{status: ok}`, or `{error}` with 404 when no library
	 *                      font is assigned to the role and 422 for an unknown role.
	 *
	 * @spec openspec/specs/custom-fonts/spec.md#requirement-an-administrator-picks-a-font-from-an-approved-library
	 */
	#[AuthorizedAdminSetting(AdminSetting::CLASS_NAME)]
	public function unassignLibrary(string $role): JSONResponse {
		try {
			$removed = $this->service->unassignLibraryFont(role: $role);
		} catch (RuntimeException $e) {
			return new JSONResponse(['error' => $e->getMessage()], $this->errorStatus(exception: $e, fallback: 500));
		}

		if ($removed === false) {
			return new JSONResponse(['error' => $this->l->t('No library font is assigned to this role.')], 404);
		}

		return new JSONResponse(['status' => 'ok']);
	}//end unassignLibrary()

	/**
	 * Delete a font (file + manifest entry).
	 *
	 * @param string $id The font id.
	 *
	 * @return JSONResponse The deletion result, or 404 when unknown.
	 *
	 * @spec openspec/specs/custom-fonts/spec.md
	 */
	#[AuthorizedAdminSetting(AdminSetting::CLASS_NAME)]
	public function delete(string $id): JSONResponse {
		if ($this->service->delete(id: $id) === false) {
			return new JSONResponse(['error' => $this->l->t('Font not found.')], 404);
		}

		return new JSONResponse(['status' => 'ok']);
	}//end delete()

	/**
	 * Serve a stored font's binary bytes.
	 *
	 * Deliberately public: a CSS `url()` font load carries no CSRF token
	 * and no session guarantee, and MUST succeed from the pre-login page
	 * (no session exists yet). The route serves only admin-curated static
	 * binaries addressed by an opaque manifest id — the manifest lookup
	 * (never a filesystem path built from the request) is the sole
	 * authorization gate, so this is a considered public surface, not a
	 * data leak (route-auth + semantic-auth gate rationale).
	 *
	 * Self-hosted webfonts. Every themed page pulls several of these, and the
	 * whole point of self-hosting them is that they load without a third-party
	 * request — so the ceiling is the loosest in the app. The id names a
	 * published font, not a credential, so no brute-force counter.
	 *
	 * @param string $id The font id (without the `.woff2` suffix — the
	 *                   route pattern strips it).
	 *
	 * @return Response The font bytes with immutable long-lived caching, or
	 *                  a bare 404 for an unknown id (no body detail).
	 *
	 * @spec openspec/specs/custom-fonts/spec.md
	 */
	#[PublicPage]
	#[NoCSRFRequired]
	#[AnonRateLimit(limit: 480, period: 60)]
	public function serve(string $id): Response {
		$content = $this->service->readFontBytes(id: $id);
		if ($content === null) {
			return new Response(Http::STATUS_NOT_FOUND);
		}

		$entry = $this->service->getEntry(id: $id);
		$response = new DataDisplayResponse($content, Http::STATUS_OK, ['Content-Type' => 'font/woff2']);
		$this->applyImmutableCache(response: $response);
		$response->setETag((string)($entry['rev'] ?? $this->service->getRevision()));

		return $response;
	}//end serve()

	/**
	 * Serve the generated `@font-face` + font-token stylesheet.
	 *
	 * Same deliberate public posture as {@see serve()} and for the same
	 * reason: the stylesheet is itself loaded via a `<link>` that must
	 * resolve before login. An empty manifest yields a 200 with an empty
	 * body (no `@font-face` rules), so a themed instance with zero uploaded
	 * fonts still resolves the URL cleanly if ever requested directly.
	 *
	 * The `@font-face` stylesheet — one fetch per page load, ahead of the fonts
	 * it declares.
	 *
	 * @return Response The generated stylesheet with immutable long-lived
	 *                  caching (the injected `<link>` carries `?v=<revision>` so a new
	 *                  upload/delete is picked up via a new URL, not a stale cache hit).
	 *
	 * @spec openspec/specs/custom-fonts/spec.md
	 */
	#[PublicPage]
	#[NoCSRFRequired]
	#[AnonRateLimit(limit: 480, period: 60)]
	public function css(): Response {
		$response = new DataDisplayResponse($this->service->buildCss(), Http::STATUS_OK, ['Content-Type' => 'text/css']);
		$this->applyImmutableCache(response: $response);
		$response->setETag((string)$this->service->getRevision());

		return $response;
	}//end css()

	/**
	 * Apply the immutable long-lived cache header shared by {@see serve()}
	 * and {@see css()}.
	 *
	 * Sets `Cache-Control` directly (rather than via `Response::cacheFor()`,
	 * which additionally resolves `\OCP\Server::get(ITimeFactory::class)`
	 * to stamp an `Expires` header) so the exact header value required by
	 * the spec is under our control and independent of a live service
	 * container — `Cache-Control` alone is what {@see spec} mandates.
	 *
	 * @param Response $response The response to annotate.
	 *
	 * @return void
	 *
	 * @spec openspec/specs/custom-fonts/spec.md
	 */
	private function applyImmutableCache(Response $response): void {
		$response->addHeader('Cache-Control', 'public, max-age=31536000, immutable');
	}//end applyImmutableCache()
}//end class
