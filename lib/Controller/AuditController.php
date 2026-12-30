<?php

/**
 * NL Design Audit Controller.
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
 * @spec openspec/specs/theming-audit/spec.md#requirement-admin-audit-endpoints
 */

declare(strict_types=1);

namespace OCA\Thematiq\Controller;

use OCA\Thematiq\Kernel\Contracts\AdminSetting;
use OCA\Thematiq\Kernel\Contracts\ThemeVersionRestoreServiceInterface;
use OCA\Thematiq\Kernel\Contracts\ThemingAuditServiceInterface;
use OCA\Thematiq\Service\ThemeVersionService;
use OCP\AppFramework\Controller;
use OCP\AppFramework\Http;
use OCP\AppFramework\Http\Attribute\AuthorizedAdminSetting;
use OCP\AppFramework\Http\DataDownloadResponse;
use OCP\AppFramework\Http\JSONResponse;
use OCP\Group\ISubAdmin;
use OCP\IGroupManager;
use OCP\IL10N;
use OCP\IRequest;
use OCP\IUserManager;

/**
 * Admin-only controller exposing the theming audit trail: the most recent
 * entries for the settings panel table, and a full-log download.
 *
 * Every method carries #[AuthorizedAdminSetting(Admin::class)] — no
 * #[PublicPage]/#[NoAdminRequired] — so both endpoints inherit the same
 * delegated-admin auth posture as the rest of the settings API.
 *
 * @spec openspec/specs/theming-audit/spec.md#requirement-admin-audit-endpoints
 */
class AuditController extends Controller {

	/**
	 * The hard cap on the `limit` query parameter.
	 *
	 * @var int
	 */
	private const MAX_LIMIT = 200;

	/**
	 * The theming audit trail service.
	 *
	 * @var ThemingAuditServiceInterface
	 */
	private ThemingAuditServiceInterface $auditService;

	/**
	 * Constructor.
	 *
	 * @param string $appName The app name.
	 * @param IRequest $request The request object.
	 * @param ThemingAuditServiceInterface $auditService The theming audit trail service.
	 * @param ThemeVersionService $versionService The kept configuration versions.
	 * @param ThemeVersionRestoreServiceInterface $restoreService Previews and restores a version.
	 * @param IUserManager $userManager Names the acting user.
	 * @param IGroupManager $groupManager Tells an administrator from a sub-admin.
	 * @param ISubAdmin $subAdmin The groups a sub-admin manages.
	 * @param IL10N $l10n Translates the Who line.
	 */
	public function __construct(
		string $appName,
		IRequest $request,
		ThemingAuditServiceInterface $auditService,
		private readonly ThemeVersionService $versionService,
		private readonly ThemeVersionRestoreServiceInterface $restoreService,
		private readonly IUserManager $userManager,
		private readonly IGroupManager $groupManager,
		private readonly ISubAdmin $subAdmin,
		private readonly IL10N $l10n,
	) {
		parent::__construct(appName: $appName, request: $request);
		$this->auditService = $auditService;
	}//end __construct()

	/**
	 * List the kept configuration versions, newest first.
	 *
	 * @return JSONResponse `{ versions: [{id, ts, actor, action}] }`.
	 *
	 * @spec openspec/specs/theme-versions/spec.md
	 */
	#[AuthorizedAdminSetting(AdminSetting::CLASS_NAME)]
	public function versions(): JSONResponse {
		return new JSONResponse(['versions' => $this->versionService->list()]);
	}//end versions()

	/**
	 * Show what restoring a version will change, writing nothing.
	 *
	 * @param string $id The version id.
	 *
	 * @return JSONResponse The preview, or 404 for an unknown id.
	 *
	 * @spec openspec/specs/theme-versions/spec.md
	 */
	#[AuthorizedAdminSetting(AdminSetting::CLASS_NAME)]
	public function previewVersion(string $id): JSONResponse {
		$preview = $this->restoreService->preview(id: $id);
		if ($preview === null) {
			return new JSONResponse(['error' => 'Unknown version.'], Http::STATUS_NOT_FOUND);
		}

		return new JSONResponse($preview);
	}//end previewVersion()

	/**
	 * Restore a version through the bundle import.
	 *
	 * @param string $id The version id.
	 *
	 * @return JSONResponse The result: 200 applied, 422 refused whole, 404 unknown id.
	 *
	 * @spec openspec/specs/theme-versions/spec.md
	 */
	#[AuthorizedAdminSetting(AdminSetting::CLASS_NAME)]
	public function restoreVersion(string $id): JSONResponse {
		$result = $this->restoreService->restore(id: $id);
		if ($result === null) {
			return new JSONResponse(['error' => 'Unknown version.'], Http::STATUS_NOT_FOUND);
		}

		if ($result['applied'] !== true) {
			return new JSONResponse($result, Http::STATUS_UNPROCESSABLE_ENTITY);
		}

		return new JSONResponse($result);
	}//end restoreVersion()

	/**
	 * List the most recent audit entries, newest first.
	 *
	 * @param int $limit Requested entry count (default 20, hard-capped at 200).
	 *
	 * @return JSONResponse `{ entries: [...], versionBytes: int }`: each entry
	 *                      also names who acted (actorName, actorRole), and
	 *                      versionBytes is what the kept versions take.
	 *
	 * @spec openspec/specs/theming-audit/spec.md#requirement-admin-audit-endpoints
	 */
	#[AuthorizedAdminSetting(AdminSetting::CLASS_NAME)]
	public function list(int $limit = 20): JSONResponse {
		$who = [];
		$entries = [];
		foreach ($this->auditService->getRecent(limit: $this->capLimit(limit: $limit)) as $entry) {
			$actor = (string)($entry['actor'] ?? '');
			$who[$actor] ??= $this->describeActor(actor: $actor);
			$entries[] = array_merge($entry, $who[$actor]);
		}

		return new JSONResponse(['entries' => $entries, 'versionBytes' => $this->versionService->totalBytes()]);
	}//end list()

	/**
	 * The Who cell of the log for an actor: a name, and how they acted (the
	 * TqLog board: "Ruud van Dijk / administrator", "Administrator / through
	 * occ", "System / background job"). An unknown user keeps their id.
	 *
	 * @param string $actor The entry's actor: a user id, `cli` or `system`.
	 *
	 * @return array{actorName: string, actorRole: string} The two lines.
	 *
	 * @spec openspec/specs/theming-audit/spec.md#requirement-admin-audit-endpoints
	 */
	private function describeActor(string $actor): array {
		$named = $this->namedActor(actor: $actor);
		if ($named !== null) {
			return $named;
		}

		$user = null;
		if ($actor !== '') {
			$user = $this->userManager->get($actor);
		}

		if ($user === null) {
			return ['actorName' => $actor, 'actorRole' => ''];
		}

		return ['actorName' => $user->getDisplayName(), 'actorRole' => $this->roleOf(actor: $actor)];
	}//end describeActor()

	/**
	 * The Who cell of an actor that is not a user: occ (`cli`) or a background job (`system`).
	 *
	 * @param string $actor The entry's actor.
	 *
	 * @return array{actorName: string, actorRole: string}|null The two lines, or null for a user id.
	 *
	 * @spec openspec/specs/theming-audit/spec.md#requirement-admin-audit-endpoints
	 */
	private function namedActor(string $actor): array|null {
		return match ($actor) {
			'cli' => ['actorName' => $this->l10n->t('Administrator'), 'actorRole' => $this->l10n->t('through occ')],
			'system' => ['actorName' => $this->l10n->t('System'), 'actorRole' => $this->l10n->t('background job')],
			default => null,
		};
	}//end namedActor()

	/**
	 * How a user acts: administrator, sub-admin (with their first group), or nothing.
	 *
	 * @param string $actor The user id.
	 *
	 * @return string The role, or an empty string for an ordinary user.
	 *
	 * @spec openspec/specs/theming-audit/spec.md#requirement-admin-audit-endpoints
	 */
	private function roleOf(string $actor): string {
		$user = $this->userManager->get($actor);
		if ($user === null) {
			return '';
		}

		if ($this->groupManager->isAdmin($actor) === true) {
			return $this->l10n->t('administrator');
		}

		$isSubAdmin = ($this->subAdmin->isSubAdmin($user) === true);
		$groups     = [];
		if ($isSubAdmin === true) {
			$groups = $this->subAdmin->getSubAdminsGroups($user);
		}

		return $this->subAdminLabel(isSubAdmin: $isSubAdmin, groups: $groups);
	}//end roleOf()

	/**
	 * The sub-admin role text, with the first group when there is one.
	 *
	 * @param bool               $isSubAdmin Whether the user is a sub-admin.
	 * @param array<int, object> $groups     The groups they administer.
	 *
	 * @return string The role, or an empty string.
	 *
	 * @spec openspec/specs/theming-audit/spec.md#requirement-admin-audit-endpoints
	 */
	private function subAdminLabel(bool $isSubAdmin, array $groups): string {
		if ($isSubAdmin === false) {
			return '';
		}

		if ($groups === []) {
			return $this->l10n->t('sub-admin');
		}

		return $this->l10n->t('sub-admin %s', [$groups[0]->getDisplayName()]);
	}//end subAdminLabel()

	/**
	 * Stream the full retained log (rotated generation + current file) as a
	 * JSONL download.
	 *
	 * @return DataDownloadResponse The `nldesign-audit.jsonl` attachment.
	 *
	 * @spec openspec/specs/theming-audit/spec.md#requirement-admin-audit-endpoints
	 */
	#[AuthorizedAdminSetting(AdminSetting::CLASS_NAME)]
	public function export(): DataDownloadResponse {
		return new DataDownloadResponse(
			data: $this->auditService->exportAll(),
			filename: 'nldesign-audit.jsonl',
			contentType: 'application/x-ndjson'
		);
	}//end export()

	/**
	 * Clamp the requested limit to `[0, MAX_LIMIT]`.
	 *
	 * @param int $limit The requested limit.
	 *
	 * @return int The clamped limit.
	 */
	private function capLimit(int $limit): int {
		if ($limit < 0) {
			return 0;
		}

		if ($limit > self::MAX_LIMIT) {
			return self::MAX_LIMIT;
		}

		return $limit;
	}//end capLimit()
}//end class
