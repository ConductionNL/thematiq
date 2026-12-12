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
	public const MAX_GROUPS = 4;

	/**
	 * The most apps in one section.
	 *
	 * @var int
	 */
	public const MAX_APPS = 24;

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

			$menu = array_merge($menu, CopyValues::picked(values: CopyValues::only(source: $source, keys: self::KEYS), language: $language));
			foreach (self::FLAGS as $flag) {
				if (is_bool($source[$flag] ?? null) === true) {
					$menu[CopyValues::camel(key: $flag)] = $source[$flag];
				}
			}

			if (is_array($source['groups'] ?? null) === true) {
				$menu['groups'] = self::groups(rows: $source['groups'], language: $language);
			}

			if (array_key_exists(AppMenuCreateItems::KEY, $source) === true) {
				$menu['createItems'] = AppMenuCreateItems::clean(value: $source[AppMenuCreateItems::KEY], language: $language);
			}

			// App by app: an administrator's groups never drop the set's icons.
			$icons = (AppMenuAppIcons::clean(value: ($source[AppMenuAppIcons::KEY] ?? null)) + ($menu['appIcons'] ?? []));
			if ($icons !== []) {
				$menu['appIcons'] = $icons;
			}
		}

		return $menu;
	}//end resolveMenu()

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
	 * The sections that may be shown: a title and at least one valid app.
	 *
	 * @param array<mixed> $rows The `groups` list as written.
	 * @param string $language The request's language code.
	 *
	 * @return array<int, array<string, mixed>> The sections.
	 *
	 * @spec openspec/specs/workplace-layout/spec.md#requirement-a-token-set-may-group-the-apps-menu
	 */
	private static function groups(array $rows, string $language): array {
		$groups = [];
		foreach ($rows as $row) {
			if (is_array($row) === false || is_array($row['apps'] ?? null) === false) {
				continue;
			}

			$title = CopyValues::pick(value: ($row['title'] ?? null), language: $language);
			$apps = self::apps(rows: $row['apps'], language: $language);
			if ($title === null || $apps === []) {
				continue;
			}

			$group = ['title' => $title, 'apps' => $apps];
			$link = self::link(row: ($row['link'] ?? null), language: $language);
			if ($link !== null) {
				$group['link'] = $link;
			}

			$groups[] = $group;
		}

		return array_slice($groups, 0, self::MAX_GROUPS);
	}//end groups()

	/**
	 * The apps of a section: an app id (lower case, digits, underscores), an
	 * optional title (the name the menu and the top bar show instead of the
	 * app's own), an optional description and an optional `href`: a path on
	 * this server the menu links a tile of its own to when Nextcloud draws no
	 * tile for the app (an app without a navigation entry).
	 *
	 * @param array<mixed> $rows The `apps` list as written.
	 * @param string $language The request's language code.
	 *
	 * @return array<int, array{id: string, title?: string, description?: string, href?: string}> The apps.
	 *
	 * @spec openspec/specs/workplace-layout/spec.md#requirement-a-token-set-may-group-the-apps-menu
	 */
	private static function apps(array $rows, string $language): array {
		$apps = [];
		foreach ($rows as $row) {
			if (is_array($row) === false) {
				$row = ['id' => $row];
			}

			$id = ($row['id'] ?? null);
			if (is_string($id) === false || preg_match('/^[a-z0-9_]{1,64}$/', $id) !== 1) {
				continue;
			}

			$app = ['id' => $id];
			$title = CopyValues::pick(value: ($row['title'] ?? null), language: $language);
			if ($title !== null) {
				$app['title'] = $title;
			}

			$description = CopyValues::pick(value: ($row['description'] ?? null), language: $language);
			if ($description !== null) {
				$app['description'] = $description;
			}

			$href = ($row['href'] ?? null);
			if (self::isLocalPath(path: $href) === true) {
				$app['href'] = $href;
			}

			$apps[] = $app;
		}

		return array_slice($apps, 0, self::MAX_APPS);
	}//end apps()

	/**
	 * Whether a value is a path on this server: a leading slash, then letters,
	 * digits, `_`, `-`, `.` and `/`, no `//` and no `..`.
	 *
	 * @param mixed $path The value.
	 *
	 * @return bool True for a local path.
	 *
	 * @psalm-assert-if-true string $path
	 *
	 * @spec openspec/changes/app-menu-link-tiles/specs/workplace-layout/spec.md
	 */
	private static function isLocalPath(mixed $path): bool {
		return is_string($path) === true
			&& preg_match('#^/[A-Za-z0-9_./-]{0,200}$#', $path) === 1
			&& str_contains($path, '//') === false
			&& str_contains($path, '..') === false;
	}//end isLocalPath()

	/**
	 * The link beside a section's heading: a label and an http(s) address or
	 * a path on this server, else null.
	 *
	 * @param mixed $row The `link` as written.
	 * @param string $language The request's language code.
	 *
	 * @return array{label: string, url: string}|null The link.
	 *
	 * @spec openspec/specs/workplace-layout/spec.md#requirement-a-token-set-may-group-the-apps-menu
	 */
	private static function link(mixed $row, string $language): ?array {
		if (is_array($row) === false) {
			return null;
		}

		$label = CopyValues::pick(value: ($row['label'] ?? null), language: $language);
		$url = CopyValues::pick(value: ($row['url'] ?? null), language: $language);
		if ($label === null || $url === null || CopyValues::isAddress(value: $url) === false) {
			return null;
		}

		return ['label' => $label, 'url' => $url];
	}//end link()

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
			$sheets = $layoutOptions->stylesheets(tokenSet: $tokenSet);
			if (in_array(LayoutOptionsService::HEADER_WORKPLACE_STYLESHEET, $sheets, true) === false) {
				return;
			}

			$l10n = $this->l10nFactory->get(Application::APP_ID);
			$menu = $this->resolveMenu(tokenSet: $tokenSet, language: $l10n->getLanguageCode());
			if ($this->listState !== null) {
				$menu = array_merge($menu, $this->listState->state(l: $l10n));
			}

			$menu = self::withExternalTitle(menu: $menu);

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
		} catch (Throwable $e) {
			$this->logger->warning(
				'thematiq: the apps menu sections failed for this render; the menu keeps one grid.',
				['app' => Application::APP_ID, 'exception' => $e]
			);
		}
	}//end inject()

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
