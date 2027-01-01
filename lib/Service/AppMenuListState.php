<?php

/**
 * Thematiq apps menu: what the ordered list needs besides the sections.
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V.
 *
 * @category  Service
 * @package   OCA\Thematiq
 * @author    Conduction <info@conduction.nl>
 * @copyright 2026 Conduction B.V.
 * @license   EUPL-1.2 https://joinup.ec.europa.eu/collection/eupl/eupl-text-eupl-12
 * @link      https://github.com/ConductionNL/thematiq
 *
 * @spec openspec/specs/apps-menu-order/spec.md#requirement-the-order-is-stored-for-the-person-on-the-server
 */

declare(strict_types=1);

namespace OCA\Thematiq\Service;

use OCP\IGroupManager;
use OCP\IL10N;
use OCP\IURLGenerator;
use OCP\IUserSession;

/**
 * The part of the `thematiq/app-menu` initial state that is not the token set's: the external
 * apps, the signed-in user's order and the texts of the toggle, the hints and the live region.
 * {@see AppMenuService::inject()} merges it into the menu.
 *
 * @SuppressWarnings(PHPMD.StaticAccess) - AppMenuExternalApp names the entry and icon of an external app.
 *
 * @spec openspec/specs/apps-menu-order/spec.md#requirement-the-order-is-stored-for-the-person-on-the-server
 */
class AppMenuListState {

	/**
	 * Constructor.
	 *
	 * @param AppMenuOrder $order The users' orders.
	 * @param IUserSession $userSession The signed-in user.
	 * @param AppMenuPins|null $pins The users' pinned apps.
	 * @param AppMenuSettings|null $settings The menu settings: the defaults and the person's own.
	 * @param IURLGenerator|null $urls Builds the address of an uploaded icon.
	 * @param IGroupManager|null $groups Whether the person is an administrator.
	 * @param AppMenuLegacyExternalApps|null $legacy Moves the admin page's external apps into the settings, once.
	 * @param WalkthroughPreferences|null $walkthrough The person's apps menu tour state.
	 * @param AppMenuSharedPins|null $shared Whether the person shares the pins with OpenProject.
	 */
	public function __construct(
		private readonly AppMenuOrder $order,
		private readonly IUserSession $userSession,
		private readonly AppMenuPins|null $pins = null,
		private readonly AppMenuSettings|null $settings = null,
		private readonly IURLGenerator|null $urls = null,
		private readonly IGroupManager|null $groups = null,
		private readonly AppMenuLegacyExternalApps|null $legacy = null,
		private readonly WalkthroughPreferences|null $walkthrough = null,
		private readonly AppMenuSharedPins|null $shared = null,
	) {
	}//end __construct()

	/**
	 * The state for this request.
	 *
	 * @param IL10N $l The language of this request.
	 *
	 * @return array<string, mixed> `external` (when an app has an address), `order`, `pins`, `settings`, `labels`,
	 *                              `pinsShared` when the pins are shared with OpenProject,
	 *                              and, with the workplace menu, `walkthrough`.
	 *
	 * @spec openspec/specs/apps-menu-order/spec.md#requirement-the-order-is-stored-for-the-person-on-the-server
	 * @spec openspec/specs/external-apps-in-the-app-menu/spec.md#requirement-the-apps-menu-lists-the-external-apps-from-menu-settings
	 * @spec openspec/specs/apps-menu-create/spec.md#requirement-the-create-row-offers-what-nextcloud-offers
	 * @spec openspec/specs/apps-menu-pins/spec.md#requirement-pins-are-stored-for-the-person-on-the-server
	 * @spec openspec/specs/apps-menu-settings/spec.md#requirement-menu-settings-are-admin-defaults-with-per-user-overrides
	 * @spec openspec/specs/apps-menu-walkthrough/spec.md#requirement-the-tour-starts-on-the-first-open-of-the-apps-menu-req-tqwt-002
	 * @spec openspec/specs/apps-menu-settings/spec.md#requirement-the-former-create-switch-moves-into-the-two-new-switches-req-tqqt-002
	 */
	public function state(IL10N $l): array {
		$this->legacy?->migrateOnce(l: $l);
		$this->settings?->moveFormerCreateSwitch();

		$user = $this->userSession->getUser();
		$state = $this->personState(userId: $user?->getUID(), l: $l);
		$state['admin'] = ($user !== null && $this->groups?->isAdmin($user->getUID()) === true);

		$state = $this->withShared(state: $state, uid: $user?->getUID());

		$walkthrough = $this->walkthroughState(settings: ($state['settings'] ?? []), userId: $user?->getUID());
		if ($walkthrough !== null) {
			$state['walkthrough'] = array_merge($walkthrough, self::replayLabels(l: $l));
		}

		$state['labels'] = self::labels(l: $l);

		return $state;
	}//end state()

	/**
	 * The state with `pinsShared` when the person's pins follow their bar in OpenProject.
	 *
	 * @param array<string, mixed> $state The state so far.
	 * @param string|null $uid The signed-in person.
	 *
	 * @return array<string, mixed> The state.
	 *
	 * @spec openspec/specs/apps-menu-pins/spec.md#requirement-the-pins-and-the-bar-in-openproject-are-the-same
	 */
	private function withShared(array $state, ?string $uid): array {
		if ($uid !== null && $this->shared?->available(userId: $uid) === true) {
			$state['pinsShared'] = true;
		}

		return $state;
	}//end withShared()

	/**
	 * The person's order and pins, and, with settings, the effective settings and external apps.
	 *
	 * @param string|null $userId The signed-in person.
	 * @param IL10N $l The language of this request.
	 *
	 * @return array<string, mixed> `order`, `pins`, and `external` and `settings` when settings are available.
	 *
	 * @spec openspec/specs/apps-menu-settings/spec.md#requirement-menu-settings-are-admin-defaults-with-per-user-overrides
	 */
	private function personState(?string $userId, IL10N $l): array {
		$state = ['order' => [], 'pins' => []];
		if ($userId !== null) {
			$state['order'] = $this->order->get(userId: $userId);
			$state['pins'] = ($this->pins?->get(userId: $userId) ?? []);
		}

		if ($this->settings === null) {
			return $state;
		}

		return array_merge($state, $this->settingsState(userId: $userId, l: $l));
	}//end personState()

	/**
	 * The person's state from the menu settings: order, pins, configured external apps, the rest.
	 *
	 * @param string|null $userId The signed-in person, null when anonymous.
	 * @param IL10N $l The language of this request.
	 *
	 * @return array<string, mixed> The state.
	 */
	private function settingsState(?string $userId, IL10N $l): array {
		$settings = $this->settings->effective(userId: $userId);
		$state = [
			'order' => $settings['order'],
			'pins' => $settings['pinned'],
			'external' => $this->withConfigured(apps: $settings['externalApps'], l: $l),
		];
		if ($state['external'] === null) {
			unset($state['external']);
		}

		unset($settings['order'], $settings['pinned'], $settings['externalApps']);
		$state['settings'] = $settings;

		return $state;
	}//end settingsState()

	/**
	 * The menu's texts in the request's language.
	 *
	 * @param IL10N $l The language of this request.
	 *
	 * @return array<string, string> The labels by key.
	 *
	 * @spec openspec/specs/apps-menu-create/spec.md#requirement-the-create-row-offers-what-nextcloud-offers
	 */
	private static function labels(IL10N $l): array {
		return array_merge(self::menuLabels(l: $l), self::createLabels(l: $l), self::pinLabels(l: $l));
	}//end labels()

	/**
	 * The texts of the menu itself: title, folding, reordering.
	 *
	 * @param IL10N $l The language of this request.
	 *
	 * @return array<string, string> The labels by key.
	 *
	 * @spec openspec/specs/apps-menu-create/spec.md#requirement-the-create-row-offers-what-nextcloud-offers
	 */
	private static function menuLabels(IL10N $l): array {
		return [
			'title' => $l->t('Apps'),
			'allApps' => $l->t('More'),
			'hideApps' => $l->t('Fewer'),
			'dragHint' => $l->t('Drag an app to reorder it or pin it to the top bar.'),
			'moveHint' => $l->t('Alt with an arrow key moves, Alt+P pins or unpins.'),
			'moved' => $l->t('{app} moved to place {place} of {total}.'),
			'saveFailed' => $l->t('The order could not be saved.'),
			'menuSettings' => $l->t('Menu settings'),
		];
	}//end menuLabels()

	/**
	 * The texts of the create row.
	 *
	 * @param IL10N $l The language of this request.
	 *
	 * @return array<string, string> The labels by key.
	 *
	 * @spec openspec/specs/apps-menu-create/spec.md#requirement-the-create-row-offers-what-nextcloud-offers
	 */
	private static function createLabels(IL10N $l): array {
		return [
			'create' => $l->t('Create'),
			'newDocument' => $l->t('New document'),
			'newSpreadsheet' => $l->t('New spreadsheet'),
			'newPresentation' => $l->t('New presentation'),
			'newWhiteboard' => $l->t('New whiteboard'),
			'newDiagram' => $l->t('New diagram'),
			'newTextFile' => $l->t('New text file'),
			'newEvent' => $l->t('New appointment'),
			'more' => $l->t('More'),
			'createFailed' => $l->t('The file could not be created.'),
		];
	}//end createLabels()

	/**
	 * The texts of pinning apps to the top bar.
	 *
	 * @param IL10N $l The language of this request.
	 *
	 * @return array<string, string> The labels by key.
	 *
	 * @spec openspec/specs/apps-menu-create/spec.md#requirement-the-create-row-offers-what-nextcloud-offers
	 */
	private static function pinLabels(IL10N $l): array {
		return [
			'pinned' => $l->t('Pinned apps'),
			'dropToPin' => $l->t('Drop to pin'),
			'releaseToRemove' => $l->t('Release to remove'),
			'pinnedApp' => $l->t('{app} pinned to the top bar.'),
			'unpinnedApp' => $l->t('{app} removed from the top bar.'),
			'pinFull' => $l->t('You can pin up to {max} apps.'),
			'pinSaveFailed' => $l->t('The pinned apps could not be saved.'),
		];
	}//end pinLabels()

	/**
	 * The tour's stored state for the person, unless the menu is the classic one or there is no tour.
	 *
	 * @param array<string, mixed> $settings The effective menu settings.
	 * @param string|null $userId The signed-in person.
	 *
	 * @return array<string, string>|null `seen`, `progress` and `appVersion`, or null.
	 *
	 * @spec openspec/specs/apps-menu-walkthrough/spec.md#requirement-the-tour-starts-on-the-first-open-of-the-apps-menu-req-tqwt-002
	 */
	private function walkthroughState(array $settings, ?string $userId): ?array {
		$style = ($settings['style'] ?? AppMenuSettings::DEFAULTS['style']);
		if ($this->walkthrough === null || $style === 'classic') {
			return null;
		}

		return $this->walkthrough->state(userId: $userId);
	}//end walkthroughState()

	/**
	 * The labels of the walkthrough's replay button and its discard question.
	 *
	 * @param IL10N $l The language of this request.
	 *
	 * @return array<string, string> `replayLabel` and `replayDiscard`.
	 *
	 * @spec openspec/specs/apps-menu-walkthrough/spec.md#requirement-the-tour-starts-on-the-first-open-of-the-apps-menu-req-tqwt-002
	 */
	private static function replayLabels(IL10N $l): array {
		return [
			'replayLabel' => $l->t('Replay walkthrough'),
			'replayDiscard' => $l->t('Drop your unsaved changes and start the walkthrough?'),
		];
	}//end replayLabels()

	/**
	 * The external apps section with the visible apps an administrator or the person added.
	 *
	 * @param array<int, array<string, mixed>> $apps The configured external apps.
	 * @param IL10N $l The language of this request.
	 *
	 * @return array<string, mixed>|null The section, or null when it has no apps.
	 *
	 * @spec openspec/specs/apps-menu-settings/spec.md#requirement-external-apps-are-checked-on-the-server
	 */
	private function withConfigured(array $apps, IL10N $l): ?array {
		$section = ['title' => $l->t('External apps'), 'note' => $l->t('opens in a new tab'), 'apps' => []];
		foreach ($apps as $app) {
			if ($app['visible'] === true) {
				$section['apps'][] = $this->externalEntry(app: $app, l: $l);
			}
		}

		if ($section['apps'] === []) {
			return null;
		}

		return $section;
	}//end withConfigured()

	/**
	 * One external app of the section: its label, line, address and icon.
	 *
	 * @param array<string, mixed> $app The configured external app.
	 * @param IL10N $l The language of this request.
	 *
	 * @return array<string, mixed> The entry.
	 *
	 * @spec openspec/specs/apps-menu-settings/spec.md#requirement-external-apps-are-checked-on-the-server
	 */
	private function externalEntry(array $app, IL10N $l): array {
		$entry = [
			'key' => AppMenuExternalApp::key(app: $app),
			'label' => AppMenuExternalApp::inLanguage(value: $app['title'], language: $l->getLanguageCode()),
			'line' => AppMenuExternalApp::inLanguage(value: $app['payoff'], language: $l->getLanguageCode()),
			'url' => $app['url'],
			'icon' => '',
		];

		return array_merge($entry, $this->externalIcon(app: $app));
	}//end externalEntry()

	/**
	 * The icon fields of one external app: a library glyph or an uploaded image.
	 *
	 * @param array<string, mixed> $app The configured external app.
	 *
	 * @return array<string, mixed> The `icon`/`stroke` or `iconUrl` fields.
	 *
	 * @spec openspec/specs/apps-menu-settings/spec.md#requirement-external-apps-are-checked-on-the-server
	 *
	 * @SuppressWarnings(PHPMD.StaticAccess) - AppMenuExternalApp holds the icon tables.
	 */
	private function externalIcon(array $app): array {
		if (isset($app['icon']['library']) === true) {
			$library = $app['icon']['library'];

			$icons = AppMenuExternalApp::icons();
			$stroke = in_array($library, AppMenuExternalApp::strokeIcons(), true);

			return ['icon' => $icons[$library], 'stroke' => $stroke];
		}

		if ($this->urls === null) {
			return [];
		}

		return ['iconUrl' => $this->urls->linkToRoute('thematiq.appMenuSettings.icon', ['id' => $app['icon']['upload']])];
	}//end externalIcon()
}//end class
