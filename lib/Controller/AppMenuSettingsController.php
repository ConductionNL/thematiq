<?php

/**
 * The apps menu settings: a person's own, the defaults for everyone, and the uploaded icons.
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
use OCA\Thematiq\Kernel\Contracts\AdminSetting;
use OCA\Thematiq\Kernel\Contracts\ThemingAuditServiceInterface;
use OCA\Thematiq\Service\AppMenuDialogLabels;
use OCA\Thematiq\Service\AppMenuExternalApp;
use OCA\Thematiq\Service\AppMenuIcons;
use OCA\Thematiq\Service\AppMenuKeys;
use OCA\Thematiq\Service\AppMenuLegacyExternalApps;
use OCA\Thematiq\Service\AppMenuPolicy;
use OCA\Thematiq\Service\AppMenuSettings;
use OCP\AppFramework\Controller;
use OCP\AppFramework\Http;
use OCP\AppFramework\Http\Attribute\AuthorizedAdminSetting;
use OCP\AppFramework\Http\Attribute\NoAdminRequired;
use OCP\AppFramework\Http\Attribute\NoCSRFRequired;
use OCP\AppFramework\Http\JSONResponse;
use OCP\AppFramework\Http\Response;
use OCP\IGroupManager;
use OCP\IL10N;
use OCP\IRequest;
use OCP\IURLGenerator;
use OCP\IUserSession;

/**
 * The Menu settings dialog's server side. A person reads the settings and writes only their own
 * personal keys; the defaults for everyone are an administrator's. Every value is checked before
 * anything is stored.
 *
 * @SuppressWarnings(PHPMD.StaticAccess) - AppMenuExternalApp holds the external app rule.
 * @SuppressWarnings(PHPMD.CouplingBetweenObjects) - one controller for the dialog's endpoints.
 * @SuppressWarnings(PHPMD.ExcessiveParameterList) - the dialog's collaborators, the audit trail of the personal policy among them.
 *
 * @spec openspec/specs/apps-menu-settings/spec.md#requirement-menu-settings-are-checked-before-they-are-stored
 */
class AppMenuSettingsController extends Controller {

	use ImageResponseTrait;

	/**
	 * Constructor.
	 *
	 * @param string $appName The app name.
	 * @param IRequest $request The request.
	 * @param AppMenuSettings $settings Reads and saves the settings.
	 * @param AppMenuKeys $keys The entries the person can see.
	 * @param AppMenuIcons $icons Keeps the uploaded icons.
	 * @param IUserSession $userSession The signed-in person.
	 * @param IGroupManager $groupManager Whether the person is an administrator.
	 * @param IURLGenerator $urls Builds the Manage apps address.
	 * @param IL10N $l The language of this request.
	 * @param AppMenuLegacyExternalApps|null $legacy Moves the admin page's external apps into the settings, once.
	 * @param ThemingAuditServiceInterface|null $audit Logs a changed personal policy.
	 */
	public function __construct(
		string $appName,
		IRequest $request,
		private readonly AppMenuSettings $settings,
		private readonly AppMenuKeys $keys,
		private readonly AppMenuIcons $icons,
		private readonly IUserSession $userSession,
		private readonly IGroupManager $groupManager,
		private readonly IURLGenerator $urls,
		private readonly IL10N $l,
		private readonly ?AppMenuLegacyExternalApps $legacy = null,
		private readonly ?ThemingAuditServiceInterface $audit = null,
	) {
		parent::__construct(appName: $appName, request: $request);
	}//end __construct()

	/**
	 * What the dialog opens with: the effective settings and the person's own keys; for an
	 * administrator also the defaults for everyone and the Manage apps address.
	 *
	 * @return JSONResponse `{labels, library, iconUrl, admin, effective, overrides, policy, adminValues, defaults?, manageUrl?}`,
	 *                      or 401 without a session.
	 *
	 * @spec openspec/specs/apps-menu-settings/spec.md#requirement-menu-settings-are-admin-defaults-with-per-user-overrides
	 * @spec openspec/specs/apps-menu-settings/spec.md#requirement-the-former-create-switch-moves-into-the-two-new-switches-req-tqqt-002
	 * @spec openspec/changes/apps-menu-personal-policy/specs/apps-menu-settings/spec.md#requirement-menu-settings-show-what-a-person-may-not-change-req-tqpp-004
	 */
	#[NoAdminRequired]
	public function show(): JSONResponse {
		$user = $this->userSession->getUser();
		if ($user === null) {
			return new JSONResponse(['error' => 'unauthorized'], Http::STATUS_UNAUTHORIZED);
		}

		$this->legacy?->migrateOnce(l: $this->l);
		$this->settings->moveFormerCreateSwitch();
		$admin = $this->groupManager->isAdmin($user->getUID());
		$data = $this->dialogData(userId: $user->getUID()) + ['admin' => $admin];
		if ($admin === true) {
			$data['defaults'] = array_merge($this->settings->base(), $this->settings->defaults());
			$data['manageUrl'] = $this->urls->linkToRoute('settings.AppSettings.viewApps');
		}

		return new JSONResponse($data);
	}//end show()

	/**
	 * What the menu settings dialog shows every user: labels, icons, and the user's own settings.
	 *
	 * @param string $userId The user.
	 *
	 * @return array<string, mixed> The dialog data.
	 */
	private function dialogData(string $userId): array {
		return [
			'labels' => AppMenuDialogLabels::labels(l: $this->l),
			'library' => AppMenuExternalApp::icons(),
			'picker' => array_keys(AppMenuExternalApp::LIBRARY),
			'stroke' => AppMenuExternalApp::strokeIcons(),
			'iconUrl' => $this->urls->linkToRoute('thematiq.appMenuSettings.icon', ['id' => '__id__']),
			'effective' => $this->settings->effective(userId: $userId),
			'overrides' => $this->settings->overrides(userId: $userId),
			'policy' => $this->settings->policy()->all(),
			'adminValues' => AppMenuPolicy::adminValues(admin: array_merge($this->settings->base(), $this->settings->defaults())),
		];
	}//end dialogData()

	/**
	 * Store the signed-in person's own keys: `order`, `pinned`, `hidden`, `externalApps`,
	 * `showCreateButton`, `showCreateRow` and `showContactsMenu`, as the personal policy lets them.
	 * Any other key, or a fixed one, is refused; a key sent as null follows the defaults again.
	 *
	 * @param array<mixed> $settings The values, by setting.
	 *
	 * @return JSONResponse `{effective}`, 400 naming the refused setting, or 401 without a session.
	 *
	 * @no-admin-idor-exempt writes only the signed-in person's own user values, keyed by the session's uid; it takes no object id.
	 *
	 * @spec openspec/specs/apps-menu-settings/spec.md#requirement-menu-settings-are-checked-before-they-are-stored
	 */
	#[NoAdminRequired]
	public function save(array $settings = []): JSONResponse {
		$user = $this->userSession->getUser();
		if ($user === null) {
			return new JSONResponse(['error' => 'unauthorized'], Http::STATUS_UNAUTHORIZED);
		}

		$uid = $user->getUID();
		try {
			$settings = self::withIds(values: $settings);
			$this->settings->saveOverrides(userId: $uid, values: $settings, known: $this->known(userId: $uid, values: $settings));
		} catch (InvalidArgumentException $e) {
			return new JSONResponse(['error' => 'invalid', 'field' => $e->getMessage()], Http::STATUS_BAD_REQUEST);
		}

		return new JSONResponse(['effective' => $this->settings->effective(userId: $uid)]);
	}//end save()

	/**
	 * Store the defaults for everyone.
	 *
	 * @param array<mixed> $settings The values, by setting.
	 *
	 * @return JSONResponse `{defaults}`, or 400 naming the refused setting.
	 *
	 * @spec openspec/specs/apps-menu-settings/spec.md#requirement-menu-settings-are-checked-before-they-are-stored
	 * @spec openspec/changes/apps-menu-personal-policy/specs/apps-menu-settings/spec.md#requirement-the-personal-policy-is-audited-and-can-be-seeded-req-tqpp-005
	 */
	#[AuthorizedAdminSetting(settings: AdminSetting::CLASS_NAME)]
	public function saveDefaults(array $settings = []): JSONResponse {
		$uid = $this->userSession->getUser()?->getUID();
		$before = $this->settings->policy()->stored();
		try {
			$settings = self::withIds(values: $settings);
			$this->settings->saveDefaults(values: $settings, known: $this->known(userId: $uid, values: $settings));
		} catch (InvalidArgumentException $e) {
			return new JSONResponse(['error' => 'invalid', 'field' => $e->getMessage()], Http::STATUS_BAD_REQUEST);
		}

		$this->auditPolicyChange(before: $before);

		return new JSONResponse(
			['defaults' => array_merge($this->settings->base(), $this->settings->defaults()), 'policy' => $this->settings->policy()->all()]
		);
	}//end saveDefaults()

	/**
	 * Write an audit line when saving the defaults changed the stored menu policy.
	 *
	 * @param array<string, mixed> $before The stored policy before the save.
	 *
	 * @return void
	 */
	private function auditPolicyChange(array $before): void {
		$after = $this->settings->policy()->stored();
		if ($after !== $before) {
			$this->audit?->log(
				action: 'toggle_changed',
				context: ['key' => AppMenuPolicy::KEY, 'old' => self::policyJson(policy: $before), 'new' => self::policyJson(policy: $after)]
			);
		}
	}//end auditPolicyChange()

	/**
	 * A stored policy as the audit trail shows it, `{}` when every key is free.
	 *
	 * @param array<string, string> $policy The keys that are not free.
	 *
	 * @return string The JSON.
	 *
	 * @spec openspec/changes/apps-menu-personal-policy/specs/apps-menu-settings/spec.md#requirement-the-personal-policy-is-audited-and-can-be-seeded-req-tqpp-005
	 */
	private static function policyJson(array $policy): string {
		if ($policy === []) {
			return '{}';
		}

		return (string)json_encode($policy);
	}//end policyJson()

	/**
	 * Remove the signed-in person's own keys.
	 *
	 * @return JSONResponse `{effective}`, or 401 without a session.
	 *
	 * @spec openspec/specs/apps-menu-settings/spec.md#requirement-reset-to-default
	 */
	#[NoAdminRequired]
	public function reset(): JSONResponse {
		$user = $this->userSession->getUser();
		if ($user === null) {
			return new JSONResponse(['error' => 'unauthorized'], Http::STATUS_UNAUTHORIZED);
		}

		$this->settings->resetOverrides(userId: $user->getUID());

		return new JSONResponse(['effective' => $this->settings->effective(userId: $user->getUID())]);
	}//end reset()

	/**
	 * Restore the shipped defaults for everyone.
	 *
	 * @return JSONResponse `{defaults}`.
	 *
	 * @spec openspec/specs/apps-menu-settings/spec.md#requirement-reset-to-default
	 */
	#[AuthorizedAdminSetting(settings: AdminSetting::CLASS_NAME)]
	public function resetDefaults(): JSONResponse {
		$before = $this->settings->policy()->stored();
		$this->settings->resetDefaults();
		if ($before !== []) {
			$this->audit?->log(action: 'toggle_changed', context: ['key' => AppMenuPolicy::KEY, 'old' => self::policyJson(policy: $before), 'new' => '{}']);
		}

		return new JSONResponse(['defaults' => $this->settings->base(), 'policy' => $this->settings->policy()->all()]);
	}//end resetDefaults()

	/**
	 * Keep an uploaded icon for an external app.
	 *
	 * @return JSONResponse `{id}`, 400 without a file, or 422 for a file that is not a PNG or a safe SVG of at most 100 kB.
	 *
	 * @no-admin-idor-exempt stores new bytes under the hash of their content; it reads or changes no existing object.
	 *
	 * @spec openspec/specs/apps-menu-settings/spec.md#requirement-external-apps-are-checked-on-the-server
	 */
	#[NoAdminRequired]
	public function uploadIcon(): JSONResponse {
		$file = $this->request->getUploadedFile('icon');
		if (empty($file) === true || isset($file['tmp_name']) === false || ($file['error'] ?? 0) !== 0) {
			return new JSONResponse(['error' => 'no_file'], Http::STATUS_BAD_REQUEST);
		}

		$id = $this->icons->store(bytes: (string)file_get_contents($file['tmp_name']));
		if ($id === null) {
			return new JSONResponse(['error' => 'bad_image'], Http::STATUS_UNPROCESSABLE_ENTITY);
		}

		return new JSONResponse(['id' => $id]);
	}//end uploadIcon()

	/**
	 * Serve an uploaded icon to a signed-in person, as an image that can run nothing.
	 *
	 * @param string $id The icon's id.
	 *
	 * @return Response The icon, or 404.
	 *
	 * @no-admin-idor-exempt icons are shared, inert images named by the hash of their bytes, shown in everyone's menu.
	 *
	 * @spec openspec/specs/apps-menu-settings/spec.md#requirement-external-apps-are-checked-on-the-server
	 */
	#[NoAdminRequired]
	#[NoCSRFRequired]
	public function icon(string $id): Response {
		return $this->imageResponse(image: $this->icons->read(id: $id), cacheControl: 'private, max-age=31536000, immutable');
	}//end icon()

	/**
	 * The values with every external app checked once, so a new app keeps the id it gets here
	 * when `order`, `pinned` or `hidden` name it.
	 *
	 * @param array<mixed> $values The values as sent.
	 *
	 * @return array<mixed> The values.
	 *
	 * @throws InvalidArgumentException When an external app is not allowed.
	 *
	 * @spec openspec/specs/apps-menu-settings/spec.md#requirement-external-apps-are-checked-on-the-server
	 */
	private static function withIds(array $values): array {
		if (array_key_exists('externalApps', $values) === false || $values['externalApps'] === null) {
			return $values;
		}

		$apps = null;
		if (is_array($values['externalApps']) === true) {
			$apps = AppMenuExternalApp::cleanList(apps: $values['externalApps']);
		}

		if ($apps === null) {
			throw new InvalidArgumentException('externalApps');
		}

		$values['externalApps'] = $apps;

		return $values;
	}//end withIds()

	/**
	 * The entry keys a list may name: what the person sees, and the external apps being saved.
	 *
	 * @param string|null $userId The person.
	 * @param array<mixed> $values The checked values.
	 *
	 * @return array<int, string> The keys.
	 */
	private function known(?string $userId, array $values): array {
		$known = $this->keys->known(userId: $userId);
		foreach (($values['externalApps'] ?? []) as $app) {
			$known[] = AppMenuExternalApp::key(app: $app);
		}

		return $known;
	}//end known()
}//end class
