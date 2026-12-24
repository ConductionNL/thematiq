<?php

/**
 * Thematiq App Menu Service.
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
 * @spec openspec/specs/workplace-layout/spec.md
 */

declare(strict_types=1);

namespace OCA\Thematiq\Service;

use OCA\Thematiq\AppInfo\Application;
use OCP\AppFramework\Services\IInitialState;
use OCP\IConfig;
use OCP\L10N\IFactory;
use Psr\Log\LoggerInterface;
use Throwable;

/**
 * The sections of the apps menu in the workplace top bar, per token set.
 *
 * Nextcloud's apps menu is one grid of every app. The AppMenu board groups
 * it: a section of the organisation's own apps ("Werk"), each with a short
 * description and an optional link beside the heading, then every other app
 * under its own heading ("Nextcloud"), and a footer with the keyboard hint
 * and "Apps beheren". Which apps form a section is not something Nextcloud
 * knows, so a token set carries it in an `app_menu` block in token-sets.json
 * and an administrator may replace any key in the app config key
 * `app_menu_config`. js/app-menu.js arranges the open menu by it.
 *
 * Texts follow {@see CopyValues}. Loaded with the workplace header style
 * only ({@see LayoutOptionsService::HEADER_WORKPLACE_STYLESHEET}).
 * Presentation, never a dependency: a failure is logged and leaves
 * Nextcloud's menu, which css/header-workplace.css still draws as the board.
 *
 * @SuppressWarnings(PHPMD.StaticAccess) - CopyValues holds the pure value rules shared with the login and not-found copy.
 * @SuppressWarnings(PHPMD.CouplingBetweenObjects) - the menu's state gathers every source of the menu (set, override,
 *                                                   list state, icons); each rule lives in its own small class.
 *
 * @spec openspec/specs/workplace-layout/spec.md
 */
class AppMenuService {

	/**
	 * The initial state key js/app-menu.js reads.
	 *
	 * @var string
	 */
	public const STATE_KEY = 'app-menu';

	/**
	 * The script under `js/`, without the extension.
	 *
	 * @var string
	 */
	public const SCRIPT = 'app-menu';

	/**
	 * The Menu settings dialog's script under `js/`, without the extension.
	 *
	 * @var string
	 */
	public const DIALOG = 'dialogs/menu-settings-dialog';

	/**
	 * The scripts {@see self::emitScript()} loads, in that order.
	 *
	 * @var list<string>
	 */
	public const SCRIPTS = [self::DIALOG, self::SCRIPT];

	/**
	 * The app config key an administrator overrides the set's block in.
	 *
	 * @var string
	 */
	public const CONFIG_KEY = 'app_menu_config';

	/**
	 * The text keys of the block; `groups` is read apart.
	 *
	 * @var array<int, string>
	 */
	public const KEYS = ['title', 'others_title', 'hint', 'manage_label', 'external_title', 'settings_label', 'count', 'hint_place'];

	/**
	 * The switches of the block: true or false as written, anything else left out.
	 *
	 * @var array<int, string>
	 */
	public const FLAGS = ['external_open'];

	/**
	 * The most sections, and the most apps in one.
	 *
	 * @var int
	 */
	public const MAX_GROUPS = AppMenuSections::MAX_GROUPS;

	/**
	 * The most apps in one section.
	 *
	 * @var int
	 */
	public const MAX_APPS = AppMenuSections::MAX_APPS;

	/**
	 * Constructor.
	 *
	 * @param IConfig $config Reads the administrator's override.
	 * @param DesignSystemService $designSystemService Reads a set's manifest entry.
	 * @param IInitialState $initialState The initial state channel.
	 * @param IFactory $l10nFactory The language of this request.
	 * @param LoggerInterface $logger Records a swallowed failure.
	 * @param AppMenuListState|null $listState The external apps, the user's order and the list's texts.
	 */
	public function __construct(
		private readonly IConfig $config,
		private readonly DesignSystemService $designSystemService,
		private readonly IInitialState $initialState,
		private readonly IFactory $l10nFactory,
		private readonly LoggerInterface $logger,
		private readonly ?AppMenuListState $listState = null,
	) {
	}//end __construct()

	/**
	 * The menu's sections for a page rendered with this token set, in this
	 * language: the set's `app_menu` block, then the override, key by key.
	 *
	 * @param string $tokenSet The token set the page renders with.
	 * @param string $language The request's language code.
	 *
	 * @return array<string, mixed> `title`, `othersTitle`, `hint`, `manageLabel`, `externalTitle`, `settingsLabel`,
	 *                              `count`, `hintPlace`, `externalOpen`, `groups`
	 *                              (each `{title, link?: {label, url}, apps: [{id, description?}]}`)
	 *                              `appIcons` (`{appId: {path, stroke?}}`) and `createItems`
	 *                              (the create menu's entries, {@see AppMenuCreateItems}).
	 *
	 * @spec openspec/specs/workplace-layout/spec.md#requirement-a-token-set-may-group-the-apps-menu
	 * @spec openspec/changes/apps-menu-board-options/specs/workplace-layout/spec.md#requirement-a-token-set-may-shape-the-apps-menus-sections-and-footer
	 * @spec openspec/specs/workplace-layout/spec.md#requirement-a-token-set-may-give-an-app-its-own-icon-in-the-apps-menu
	 */
	public function resolveMenu(string $tokenSet, string $language): array {
		$meta = $this->designSystemService->getTokenSetMeta(tokenSetId: $tokenSet);
		$fromSet = ($meta['app_menu'] ?? null);
		$fromAdmin = json_decode($this->config->getAppValue(Application::APP_ID, self::CONFIG_KEY, ''), true);

		$menu = [];
		foreach ([$fromSet, $fromAdmin] as $source) {
			if (is_array($source) === false) {
				continue;
			}

			$menu = array_merge($menu, self::layerOf(source: $source, language: $language));
			$menu = self::withAppIcons(menu: $menu, source: $source);
			$menu = self::withAppTitles(menu: $menu, source: $source, language: $language);
		}

		return $menu;
	}//end resolveMenu()

	/**
	 * What one block of the menu configuration adds: its texts, switches, sections and create items.
	 *
	 * @param array<array-key, mixed> $source The set's `app_menu` block or the administrator's stored one.
	 * @param string $language The request's language.
	 *
	 * @return array<string, mixed> The resolved keys of this block.
	 */
	private static function layerOf(array $source, string $language): array {
		$layer = CopyValues::picked(values: CopyValues::only(source: $source, keys: self::KEYS), language: $language);
		foreach (self::FLAGS as $flag) {
			if (is_bool($source[$flag] ?? null) === true) {
				$layer[CopyValues::camel(key: $flag)] = $source[$flag];
			}
		}

		if (is_array($source['groups'] ?? null) === true) {
			$layer['groups'] = AppMenuSections::groups(rows: $source['groups'], language: $language);
		}

		if (array_key_exists(AppMenuCreateItems::KEY, $source) === true) {
			$layer['createItems'] = AppMenuCreateItems::clean(value: $source[AppMenuCreateItems::KEY], language: $language);
		}

		return $layer;
	}//end layerOf()

	/**
	 * The menu with the block's app icons added. App by app: an administrator's groups never drop the set's icons.
	 *
	 * @param array<string, mixed> $menu The menu so far.
	 * @param array<array-key, mixed> $source The block.
	 *
	 * @return array<string, mixed> The menu, with `appIcons` where there are any.
	 */
	private static function withAppIcons(array $menu, array $source): array {
		$icons = (AppMenuAppIcons::clean(value: ($source[AppMenuAppIcons::KEY] ?? null)) + ($menu['appIcons'] ?? []));
		if ($icons !== []) {
			$menu['appIcons'] = $icons;
		}

		return $menu;
	}//end withAppIcons()

	/**
	 * The menu with the block's app titles added, app by app like the icons.
	 *
	 * @param array<string, mixed> $menu The menu so far.
	 * @param array<array-key, mixed> $source The block.
	 * @param string $language The request's language.
	 *
	 * @return array<string, mixed> The menu, with `appTitles` where there are any.
	 *
	 * @spec openspec/changes/menu-app-titles/specs/workplace-layout/spec.md#requirement-a-token-set-may-rename-an-app-without-grouping-the-menu
	 */
	private static function withAppTitles(array $menu, array $source, string $language): array {
		$titles = (AppMenuAppTitles::clean(value: ($source[AppMenuAppTitles::KEY] ?? null), language: $language) + ($menu['appTitles'] ?? []));
		if ($titles !== []) {
			$menu['appTitles'] = $titles;
		}

		return $menu;
	}//end withAppTitles()

	/**
	 * The heading of the external apps section: the configured `external_title` when there is one,
	 * else the list's own words. The key itself never reaches the page.
	 *
	 * @param array<string, mixed> $menu The resolved menu with the list's state.
	 *
	 * @return array<string, mixed> The menu, its external section retitled.
	 *
	 * @spec openspec/specs/workplace-layout/spec.md#requirement-a-token-set-may-group-the-apps-menu
	 */
	private static function withExternalTitle(array $menu): array {
		$title = ($menu['externalTitle'] ?? null);
		unset($menu['externalTitle']);
		if (is_string($title) === true && is_array($menu['external'] ?? null) === true) {
			$menu['external']['title'] = $title;
		}

		return $menu;
	}//end withExternalTitle()

	/**
	 * Provide the sections and load the script, for a page whose header style
	 * resolves to `workplace`. Fails open.
	 *
	 * @param string $tokenSet The token set the page renders with.
	 * @param LayoutOptionsService $layoutOptions Resolves the page's layout stylesheets.
	 *
	 * @return void
	 *
	 * @spec openspec/specs/workplace-layout/spec.md#requirement-the-workplace-header-draws-the-apps-menu-of-the-board
	 * @spec openspec/specs/external-apps-in-the-app-menu/spec.md#requirement-the-apps-menu-lists-the-external-apps-from-menu-settings
	 * @spec openspec/specs/apps-menu-settings/spec.md#requirement-the-contacts-menu-in-the-top-bar-switches-off-for-a-person-req-tqcm-001
	 */
	public function inject(string $tokenSet, LayoutOptionsService $layoutOptions): void {
		try {
			$menu = $this->pageMenu(tokenSet: $tokenSet, layoutOptions: $layoutOptions);
			if ($menu !== null) {
				$this->emitMenu(menu: $menu);
			}
		} catch (Throwable $e) {
			$this->logger->warning(
				'thematiq: the apps menu sections failed for this render; the menu keeps one grid.',
				['app' => Application::APP_ID, 'exception' => $e]
			);
		}
	}//end inject()

	/**
	 * Hand the menu to the page with its script and styles. The classic style
	 * only reaches the page for an administrator, who edits it there.
	 *
	 * @param array<string, mixed> $menu The page menu.
	 *
	 * @return void
	 */
	private function emitMenu(array $menu): void {
		// Before the classic style's return, so both menu styles lose the button.
		if (($menu['settings']['showContactsMenu'] ?? AppMenuSettings::DEFAULTS['showContactsMenu']) === false) {
			$this->emitNoContactsStyle();
		}

		$workplace = ($menu['settings']['style'] ?? AppMenuSettings::DEFAULTS['style']) !== 'classic';
		if ($workplace === false && ($menu['admin'] ?? false) !== true) {
			return;
		}

		$this->initialState->provideInitialState(self::STATE_KEY, $menu);
		$this->emitScript();
		if ($workplace === true) {
			$this->emitMenuStyle();
		}
	}//end emitMenu()

	/**
	 * The menu for a page whose header style resolves to `workplace`, with the list's state
	 * and the external section's title; null for any other header.
	 *
	 * @param string $tokenSet The token set the page renders with.
	 * @param LayoutOptionsService $layoutOptions Resolves the page's layout stylesheets.
	 *
	 * @return array<string, mixed>|null The menu, or null when the page has no workplace header.
	 *
	 * @spec openspec/specs/workplace-layout/spec.md#requirement-the-workplace-header-draws-the-apps-menu-of-the-board
	 */
	private function pageMenu(string $tokenSet, LayoutOptionsService $layoutOptions): ?array {
		$sheets = $layoutOptions->stylesheets(tokenSet: $tokenSet);
		if (in_array(LayoutOptionsService::HEADER_WORKPLACE_STYLESHEET, $sheets, true) === false) {
			return null;
		}

		$l10n = $this->l10nFactory->get(Application::APP_ID);
		$menu = $this->resolveMenu(tokenSet: $tokenSet, language: $l10n->getLanguageCode());
		if ($this->listState !== null) {
			$menu = array_merge($menu, $this->listState->state(l: $l10n));
		}

		return self::withExternalTitle(menu: $menu);
	}//end pageMenu()

	/**
	 * Load js/app-menu.js and the Menu settings dialog with its stylesheet. A seam, so unit tests
	 * need no Nextcloud bootstrap.
	 *
	 * @return void
	 *
	 * @spec openspec/specs/workplace-layout/spec.md#requirement-the-workplace-header-draws-the-apps-menu-of-the-board
	 */
	protected function emitScript(): void {
		foreach (self::SCRIPTS as $script) {
			\OCP\Util::addScript(application: Application::APP_ID, file: $script);
		}
		\OCP\Util::addStyle(application: Application::APP_ID, file: 'menu-settings-dialog');
	}//end emitScript()

	/**
	 * Load css/app-menu.css, the workplace menu's look. A seam, so unit tests need no Nextcloud
	 * bootstrap.
	 *
	 * @return void
	 *
	 * @spec openspec/specs/apps-menu-settings/spec.md#requirement-the-classic-style-leaves-nextclouds-apps-menu-alone
	 */
	protected function emitMenuStyle(): void {
		\OCP\Util::addStyle(application: Application::APP_ID, file: self::SCRIPT);
	}//end emitMenuStyle()

	/**
	 * Load css/top-bar-no-contacts.css, which leaves Nextcloud's contacts menu out of the top bar.
	 * With the page, so the button never shows first. A seam, so unit tests need no Nextcloud
	 * bootstrap.
	 *
	 * @return void
	 *
	 * @spec openspec/specs/apps-menu-settings/spec.md#requirement-the-contacts-menu-in-the-top-bar-switches-off-for-a-person-req-tqcm-001
	 */
	protected function emitNoContactsStyle(): void {
		\OCP\Util::addStyle(application: Application::APP_ID, file: 'top-bar-no-contacts');
	}//end emitNoContactsStyle()
}//end class
