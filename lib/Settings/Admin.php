<?php

/**
 * NL Design Admin Settings.
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V.
 *
 * @category  Settings
 * @package   OCA\Thematiq
 * @author    Conduction <info@conduction.nl>
 * @copyright 2026 Conduction B.V.
 * @license   EUPL-1.2 https://joinup.ec.europa.eu/collection/eupl/eupl-text-eupl-12
 * @link      https://github.com/ConductionNL/thematiq
 *
 * @spec openspec/specs/admin-settings/spec.md
 * @spec openspec/specs/admin-settings/spec.md#requirement-session-preview-controls
 * @spec openspec/specs/icon-packs/spec.md
 */

declare(strict_types=1);

namespace OCA\Thematiq\Settings;

use OCA\Thematiq\AppInfo\Application;
use OCA\Thematiq\Service\AppMenuTopBarTitles;
use OCA\Thematiq\Service\EmailThemingService;
use OCA\Thematiq\Service\TokenSetSelectionPolicy;
use OCP\AppFramework\Http\TemplateResponse;
use OCP\IConfig;
use OCP\IUserSession;
use OCP\Settings\IDelegatedSettings;

/**
 * Admin settings form for NL Design.
 *
 * Provides the configuration interface for selecting design token sets.
 * Implements IDelegatedSettings so AuthorizedAdminSetting can reference this class.
 *
 * @spec openspec/specs/admin-settings/spec.md
 */
class Admin implements IDelegatedSettings {

	/**
	 * Where the Documentation link goes for a design system without docs of its own.
	 *
	 * @var string
	 */
	public const DEFAULT_DOCUMENTATION_URL = 'https://thematiq.conduction.nl';

	/**
	 * The form state the template receives, in this order.
	 *
	 * @var array<int, string>
	 */
	private const TEMPLATE_STATE_KEYS = [
		'tokenSets', 'currentTokenSet', 'currentDesignSystem', 'hideSlogan', 'showMenuLabels', 'primaryDrivesComponents',
		'darkVariantsEnabled', 'marianneEnabled', 'emailThemingState', 'emailFooterConfig', 'occEnableCommand',
		'occDisableCommand', 'activePreview', 'activeIconPacks', 'iconPackSource',
	];

	/**
	 * The application configuration service.
	 *
	 * @var IConfig
	 */
	private IConfig $config;

	/**
	 * The services the form reads its state from.
	 *
	 * @var AdminFormServices
	 */
	private AdminFormServices $services;

	/**
	 * The initial state, the request and the playground boot state.
	 *
	 * @var AdminPageState
	 */
	private AdminPageState $page;

	/**
	 * The user session — resolves the requesting admin's uid for the
	 * active-preview row.
	 *
	 * @var IUserSession
	 */
	private IUserSession $userSession;

	/**
	 * Constructor.
	 *
	 * @param IConfig $config The config service.
	 * @param IUserSession $userSession The user session.
	 * @param AdminFormServices $services The services the form reads its state from.
	 * @param AdminPageState $page The initial state, the request and the playground boot state.
	 */
	public function __construct(
		IConfig $config,
		IUserSession $userSession,
		AdminFormServices $services,
		AdminPageState $page,
	) {
		$this->config = $config;
		$this->userSession = $userSession;
		$this->services = $services;
		$this->page = $page;
	}//end __construct()

	/**
	 * Get the settings form.
	 *
	 * @return TemplateResponse The settings form template.
	 *
	 * @spec openspec/specs/admin-settings/spec.md
	 * @spec openspec/specs/dark-mode/spec.md
	 * @spec openspec/specs/marianne-font/spec.md
	 */
	public function getForm(): TemplateResponse {
		$state = $this->formState();
		$this->publishBootState(state: $state);

		return new TemplateResponse(Application::APP_ID, 'settings/admin', $this->templateParams(state: $state));
	}//end getForm()

	/**
	 * Everything the form shows: the selectable sets, the current one and its design system, the
	 * flags, the e-mail theming, the signed-in admin's preview and the active icon packs.
	 *
	 * @return array<string, mixed>
	 *
	 * @spec openspec/specs/admin-settings/spec.md
	 */
	private function formState(): array {
		// The PICKER, not the catalogue. See TokenSetSelectionPolicy.
		$tokenSets = $this->selectableTokenSets();
		$currentTokenSet = $this->config->getAppValue(Application::APP_ID, 'token_set', 'nextcloud');
		$state = ['tokenSets' => $tokenSets, 'currentTokenSet' => $currentTokenSet] + $this->flagState();
		$state['currentDesignSystem'] = $this->designSystemOf(tokenSets: $tokenSets, tokenSetId: $currentTokenSet);
		$state['emailThemingState'] = $this->services->emailTheming->getState();
		$state['emailFooterConfig'] = $this->services->emailTheming->getFooterConfig();
		$state['occEnableCommand'] = EmailThemingService::OCC_ENABLE_COMMAND;
		$state['occDisableCommand'] = EmailThemingService::OCC_DISABLE_COMMAND;
		$state['activePreview'] = $this->getActivePreviewForCurrentUser();
		[$state['activeIconPacks'], $state['iconPackSource']] = $this->getActiveIconPackIndicator(tokenSetId: $currentTokenSet);

		return $state;
	}//end formState()

	/**
	 * The admin's on/off choices.
	 *
	 * `primaryDrivesComponents`: whether the brand primary overrules every component token it used
	 * to drive. OFF by default, which costs nothing visually: with no per-component value stored,
	 * the component tokens already resolve to the brand primary. Turning it ON gives that back up.
	 * `confirmSaveStock`/`confirmSaveTheme`: whether Save overrides asks first. Both default ON: the
	 * first save is the one most worth a question, and the dialogs are the only place the "keep
	 * this as a new token set" choice is offered.
	 *
	 * @return array<string, bool>
	 *
	 * @spec openspec/specs/admin-settings/spec.md
	 * @spec openspec/specs/admin-settings/spec.md
	 */
	private function flagState(): array {
		return [
			'hideSlogan' => $this->isFlagOn(key: 'hide_slogan'),
			// "Show titles in the top bar" (apps-menu-show-titles REQ-TQMT-005), in the old checkbox's place.
			'showMenuLabels' => (new AppMenuTopBarTitles(config: $this->config))->isOn(),
			'primaryDrivesComponents' => $this->isFlagOn(key: 'primary_drives_components'),
			'confirmSaveStock' => $this->isFlagOn(key: 'confirm_save_stock', fallback: '1'),
			'confirmSaveTheme' => $this->isFlagOn(key: 'confirm_save_theme', fallback: '1'),
			'darkVariantsEnabled' => $this->isFlagOn(key: 'dark_variants', fallback: '1'),
			'marianneEnabled' => $this->isFlagOn(key: 'marianne_enabled'),
			'coreThemingFollows' => $this->isFlagOn(key: 'core_theming_follows_set'),
		];
	}//end flagState()

	/**
	 * The design system behind a token set, from the already-fetched inventory.
	 *
	 * It gates the Marianne notice's server-rendered visibility; js/admin.js re-derives it
	 * client-side on selection change from the same `data-design-system` option attribute.
	 *
	 * @param array<int, array<string, mixed>> $tokenSets The selectable sets.
	 * @param string $tokenSetId The current set.
	 *
	 * @return string `nldesign` when the set is not among them.
	 *
	 * @spec openspec/specs/admin-settings/spec.md
	 */
	private function designSystemOf(array $tokenSets, string $tokenSetId): string {
		foreach ($tokenSets as $tokenSet) {
			if ($tokenSet['id'] === $tokenSetId) {
				return $tokenSet['design_system'];
			}
		}

		return 'nldesign';
	}//end designSystemOf()

	/**
	 * Publish the server state js/admin.js needs at boot over the canonical channel (ADR-004).
	 *
	 * The save-confirmation flags go through initial state rather than the template because the two
	 * controls they drive are rendered by js/admin.js inside the token editor. The e-mail theming
	 * state does too: js/admin-email-panel.js says in the header whether the template is on.
	 *
	 * @param array<string, mixed> $state The form state.
	 *
	 * @return void
	 *
	 * @spec openspec/specs/admin-settings/spec.md
	 */
	private function publishBootState(array $state): void {
		foreach (['tokenSets', 'currentTokenSet', 'confirmSaveStock', 'confirmSaveTheme', 'coreThemingFollows', 'emailThemingState'] as $key) {
			$this->page->initialState->provideInitialState($key, $state[$key]);
		}

		$this->publishPreviewState(activePreview: $state['activePreview'], iconPackSource: $state['iconPackSource']);
		$this->publishPlaygroundState(currentTokenSet: $state['currentTokenSet'], activePreview: $state['activePreview']);
		$this->publishBootReads(currentTokenSet: $state['currentTokenSet']);
	}//end publishBootState()

	/**
	 * Hand the page the answers to the GETs its blocks make as it opens (`bootReads`), so they
	 * do not queue behind one another in the browser. js/lib/bootReads.js serves them.
	 *
	 * The editor opens on the persisted set (a session preview does not change what it edits).
	 *
	 * @param string $currentTokenSet The persisted token set id.
	 *
	 * @return void
	 *
	 * @spec openspec/specs/admin-settings/spec.md
	 */
	private function publishBootReads(string $currentTokenSet): void {
		if ($this->page->bootReads === null) {
			return;
		}

		$this->page->initialState->provideInitialState('bootReads', $this->page->bootReads->forTokenSet(tokenSetId: $currentTokenSet));
	}//end publishBootReads()

	/**
	 * The template parameters: the form state, the mock switch, the environment marker, the
	 * layout choices and the documentation link.
	 *
	 * `?mock=1` layers the theming-makeover visual shells (js/admin-mock.js, css/admin-mock.css)
	 * over the real panel so they can be screenshotted from a running instance.
	 *
	 * @param array<string, mixed> $state The form state.
	 *
	 * @return array<string, mixed>
	 *
	 * @spec openspec/specs/admin-settings/spec.md
	 */
	private function templateParams(array $state): array {
		$params = [];
		foreach (self::TEMPLATE_STATE_KEYS as $key) {
			$params[$key] = $state[$key];
		}

		$params['mockUi'] = ($this->page->request->getParam('mock') === '1');

		return $params + $this->environmentParams() + $this->layoutParams() + $this->coreThemingParams(state: $state)
			+ $this->documentationParams(designSystem: $state['currentDesignSystem']);
	}//end templateParams()

	/**
	 * The administrator's own layout choices, as stored. An empty value means
	 * the option follows the active token set.
	 *
	 * Read straight from the app config, under the two keys
	 * `LayoutOptionsService` owns, rather than through that service: this
	 * class is at PHPMD's coupling limit, and the template needs only the raw
	 * strings. It selects "Follow the theme" for any value it does not know,
	 * which is how the service reads one too.
	 *
	 * @return array{
	 *     workplaceLayout: string,
	 *     brandStripe: string,
	 *     navigationWidth: string,
	 *     navigationActiveStyle: string,
	 *     brandStripePlacement: string,
	 *     brandStripeEdge: string,
	 *     workplaceBarLogo: string,
	 *     loginWatermark: string,
	 *     headerStyle: string,
	 *     menuStyle: string,
	 *     showCreateButton: bool,
	 *     showCreateRow: bool,
	 *     showContactsMenu: bool
	 * } The template parameters.
	 *
	 * @spec openspec/specs/workplace-layout/spec.md#requirement-the-workplace-layout-is-an-admin-option
	 * @spec openspec/specs/brand-stripe/spec.md#requirement-the-brand-stripe-is-an-admin-option
	 * @spec openspec/specs/workplace-layout/spec.md#requirement-the-navigation-width-is-an-admin-option
	 * @spec openspec/specs/apps-menu-settings/spec.md#requirement-the-administrator-sets-the-defaults-on-thematiqs-admin-page-req-tqqt-003
	 * @spec openspec/specs/apps-menu-settings/spec.md#requirement-the-administrator-sets-the-contacts-menu-default-on-thematiqs-admin-page-req-tqcm-002
	 */
	private function layoutParams(): array {
		return [
			'workplaceLayout' => $this->config->getAppValue(Application::APP_ID, 'workplace_layout', ''),
			'brandStripe' => $this->config->getAppValue(Application::APP_ID, 'brand_stripe', ''),
			'navigationWidth' => $this->config->getAppValue(Application::APP_ID, 'navigation_width', ''),
			'navigationActiveStyle' => $this->config->getAppValue(Application::APP_ID, 'navigation_active_style', ''),
			'brandStripePlacement' => $this->config->getAppValue(Application::APP_ID, 'brand_stripe_placement', ''),
			'brandStripeEdge' => $this->config->getAppValue(Application::APP_ID, 'brand_stripe_edge', ''),
			'workplaceBarLogo' => $this->config->getAppValue(Application::APP_ID, 'workplace_bar_logo', ''),
			'loginWatermark' => $this->config->getAppValue(Application::APP_ID, 'login_watermark', ''),
			'headerStyle' => $this->config->getAppValue(Application::APP_ID, 'header_style', ''),
			'menuStyle' => $this->menuValue(key: 'style', fallback: 'workplace'),
			'showCreateButton' => $this->createSwitch(key: 'showCreateButton'),
			'showCreateRow' => $this->createSwitch(key: 'showCreateRow'),
			'showContactsMenu' => $this->menuSwitch(key: 'showContactsMenu'),
		];
	}//end layoutParams()

	/**
	 * One of the administrator's apps menu values (app value `menu.<key>`, stored as JSON), as
	 * stored, read straight from the app config for the same coupling reason as layoutParams().
	 *
	 * @param string $key The menu key.
	 * @param string $fallback What an absent or unreadable value gives.
	 *
	 * @return string The value.
	 *
	 * @spec openspec/specs/apps-menu-settings/spec.md#requirement-the-administrator-sets-the-defaults-on-thematiqs-admin-page-req-tqqt-003
	 */
	private function menuValue(string $key, string $fallback): string {
		$value = json_decode($this->config->getAppValue(Application::APP_ID, 'menu.' . $key, ''), true);
		if (is_string($value) === true && $value !== '') {
			return $value;
		}

		return $fallback;
	}//end menuValue()

	/**
	 * The administrator's value of one create switch: its own app value, else the former single
	 * switch `menu.showCreateActions` while that is not moved yet, else on.
	 *
	 * @param string $key `showCreateButton` or `showCreateRow`.
	 *
	 * @return bool Whether the switch is on for everyone.
	 *
	 * @spec openspec/specs/apps-menu-settings/spec.md#requirement-the-administrator-sets-the-defaults-on-thematiqs-admin-page-req-tqqt-003
	 */
	private function createSwitch(string $key): bool {
		foreach (['menu.' . $key, 'menu.showCreateActions'] as $stored) {
			$value = json_decode($this->config->getAppValue(Application::APP_ID, $stored, ''), true);
			if (is_bool($value) === true) {
				return $value;
			}
		}

		return true;
	}//end createSwitch()

	/**
	 * The administrator's value of one apps menu switch (app value `menu.<key>`, JSON), on when
	 * absent or unreadable.
	 *
	 * @param string $key The switch, such as `showContactsMenu`.
	 *
	 * @return bool Whether the switch is on for everyone.
	 *
	 * @spec openspec/specs/apps-menu-settings/spec.md#requirement-the-administrator-sets-the-contacts-menu-default-on-thematiqs-admin-page-req-tqcm-002
	 */
	private function menuSwitch(string $key): bool {
		$value = json_decode($this->config->getAppValue(Application::APP_ID, 'menu.' . $key, ''), true);
		if (is_bool($value) === true) {
			return $value;
		}

		return true;
	}//end menuSwitch()

	/**
	 * Nextcloud's own theming values, for the cards of the Name, colour and logo tab.
	 *
	 * Read raw from the theming app's config, as Nextcloud stores them; the cards write them back
	 * through Nextcloud's own theming endpoints. An empty value means Nextcloud's default.
	 *
	 * @param array<string, mixed> $state The form state, for the active set's name.
	 *
	 * @return array<string, mixed> The template parameters: coreTheming, coreDefaults, activeSetName, coreFollows and darkLogo.
	 *
	 * @spec openspec/specs/admin-settings/spec.md#requirement-the-name-colour-and-logo-tab-is-drawn-as-tqadminnamecolourlogo-req-aset-107
	 */
	private function coreThemingParams(array $state): array {
		$values = [];
		$keys = [
			'name', 'url', 'slogan', 'imprintUrl', 'privacyUrl',
			'primary_color', 'background_color', 'logoMime', 'backgroundMime', 'faviconMime',
		];
		foreach ($keys as $key) {
			$values[$key] = $this->config->getAppValue('theming', $key, '');
		}

		$setName = (string)$state['currentTokenSet'];
		foreach ((array)$state['tokenSets'] as $tokenSet) {
			if (is_array($tokenSet) === true && ($tokenSet['id'] ?? null) === $state['currentTokenSet']) {
				$setName = (string)($tokenSet['name'] ?? $setName);
			}
		}

		return [
			'coreTheming' => $values,
			'coreDefaults' => $this->services->coreDefaults(),
			'activeSetName' => $setName,
			'coreFollows' => ($state['coreThemingFollows'] ?? false) === true,
			'darkLogo' => $this->services->darkLogoParams(tokenSet: (string)$state['currentTokenSet']),
		];
	}//end coreThemingParams()

	/**
	 * The environment config.php declares, shown read-only, and the command
	 * that sets it.
	 *
	 * @return array{environment: string, environmentCommand: string} The template parameters.
	 *
	 * @spec openspec/specs/environment-marker/spec.md
	 */
	private function environmentParams(): array {
		return [
			'environment' => strtolower(trim($this->config->getSystemValueString(Application::ENVIRONMENT_CONFIG_KEY, ''))),
			'environmentCommand' => Application::ENVIRONMENT_OCC_COMMAND,
		];
	}//end environmentParams()

	/**
	 * The Documentation link for the current design system, as a template
	 * parameter, and every design system's link for js/admin.js.
	 *
	 * A design system names its docs in `documentation_url` in
	 * design-systems.json; one that names none gets this app's docs. The link
	 * follows the design system of the set picked in the dropdown, so the
	 * script needs every design system's link, not only the current one's (#662).
	 *
	 * @param string $designSystem The current token set's design system.
	 *
	 * @return array{documentationUrl: string} The template parameter.
	 *
	 * @spec openspec/specs/admin-settings/spec.md#requirement-documentation-link-follows-the-design-system
	 */
	private function documentationParams(string $designSystem): array {
		$urls = [];
		foreach ($this->services->designSystems->getDesignSystems() as $id => $entry) {
			$url = ($entry['documentation_url'] ?? '');
			// Only an https link: the manifest must not put a javascript: URL in the header.
			if (is_string($url) === false || str_starts_with($url, 'https://') === false) {
				$url = self::DEFAULT_DOCUMENTATION_URL;
			}

			$urls[(string)$id] = $url;
		}

		$this->page->initialState->provideInitialState('designSystemDocs', $urls);

		return ['documentationUrl' => ($urls[$designSystem] ?? self::DEFAULT_DOCUMENTATION_URL)];
	}//end documentationParams()

	/**
	 * Reads one on/off appconfig flag.
	 *
	 * Every toggle on this panel is stored the same way — the string '1' or
	 * '0' under the app id — and getForm() read five of them as five identical
	 * five-line blocks. One name for that shape keeps the method at the length
	 * phpmd allows and keeps the default visible at the call site, which is the
	 * part that differs between them.
	 *
	 * @param string $key The appconfig key.
	 * @param string $fallback The value to assume when the key was never set.
	 *
	 * @return bool Whether the flag is on.
	 */
	private function isFlagOn(string $key, string $fallback = '0'): bool {
		return ($this->config->getAppValue(Application::APP_ID, $key, $fallback) === '1');
	}//end isFlagOn()

	/**
	 * Publish the two initial-state keys the preview banner and the icon-pack
	 * indicator read.
	 *
	 * `activePreview` is normalised to an empty array rather than passed as
	 * null: `provideInitialState(null)` writes "Failed to provideInitialState"
	 * to the log and provides nothing at all, so the key would be absent,
	 * `loadState` would return its fallback, and the panel would look correct
	 * while the server logged a warning on every admin page load. An empty
	 * array is the same "no preview" fact in a shape the service carries.
	 *
	 * @param array<string, mixed>|null $activePreview The active session preview, or null when there is none.
	 * @param string $iconPackSource Whether the pack list came from the design system or an override.
	 *
	 * @return void
	 *
	 * @spec openspec/specs/theme-preview/spec.md
	 * @spec openspec/specs/icon-packs/spec.md
	 */
	private function publishPreviewState(?array $activePreview, string $iconPackSource): void {
		$this->page->initialState->provideInitialState('activePreview', ($activePreview ?? []));
		$this->page->initialState->provideInitialState('iconPackSource', $iconPackSource);
	}//end publishPreviewState()

	/**
	 * Publish what the component playground reads at boot.
	 *
	 * The instrument (js/playground.js) rebuilds the token editor below into a
	 * selector / stage / tokens view. Everything it shows is data published
	 * here — the script decides none of it.
	 *
	 * The set it describes is the one the page is WEARING, so a session
	 * preview wins over the persisted set: an admin previewing a set and
	 * opening a component must be shown the set in front of them.
	 *
	 * Keys are forwarded rather than named here so the service stays the one
	 * place that decides what the instrument is given.
	 *
	 * @param string $currentTokenSet The persisted token set id.
	 * @param array<string, mixed>|null $activePreview The active session preview, or null when there is none.
	 *
	 * @return void
	 *
	 * @spec openspec/specs/component-playground/spec.md
	 */
	private function publishPlaygroundState(string $currentTokenSet, ?array $activePreview): void {
		$playgroundSet = $currentTokenSet;
		if ($activePreview !== null) {
			$playgroundSet = $activePreview['tokenSet'];
		}

		foreach ($this->page->playground->getInitialState(tokenSetId: $playgroundSet) as $key => $value) {
			$this->page->initialState->provideInitialState($key, $value);
		}
	}//end publishPlaygroundState()

	/**
	 * Resolve the read-only "active icon pack" indicator: the resolved
	 * ordered pack list for the currently persisted token set, and whether
	 * that resolution came from the design system default or an admin
	 * override (`openspec/specs/icon-packs/spec.md`).
	 *
	 * @param string $tokenSetId The currently persisted (instance-wide) token set id.
	 *
	 * @return array{0: string[], 1: 'design-system'|'override'} `[activeIconPacks, iconPackSource]`.
	 *
	 * @spec openspec/specs/icon-packs/spec.md
	 */
	private function getActiveIconPackIndicator(string $tokenSetId): array {
		$activeIconPacks = $this->services->designSystems->resolveActiveIconPacks(tokenSetId: $tokenSetId);

		$override = trim($this->config->getAppValue(Application::APP_ID, 'icon_pack', ''));

		$iconPackSource = 'design-system';
		if ($override !== '' && $activeIconPacks === [$override]) {
			$iconPackSource = 'override';
		}

		return [$activeIconPacks, $iconPackSource];
	}//end getActiveIconPackIndicator()

	/**
	 * Resolve the requesting admin's active preview (name + token set id), or
	 * null when they have none — drives the settings panel's active-preview
	 * row (admin-settings spec: Session Preview Controls).
	 *
	 * @return array{tokenSet: string, name: string}|null The active preview, or null.
	 *
	 * @spec openspec/specs/admin-settings/spec.md#requirement-session-preview-controls
	 */
	private function getActivePreviewForCurrentUser(): ?array {
		$uid = $this->userSession->getUser()?->getUID();
		if ($uid === null) {
			return null;
		}

		$preview = $this->services->previews->getActivePreview(uid: $uid);
		if ($preview === null) {
			return null;
		}

		return [
			'tokenSet' => $preview['tokenSet'],
			'name' => $this->previewName(tokenSetId: $preview['tokenSet']),
		];
	}//end getActivePreviewForCurrentUser()

	/**
	 * The display name of a token set, or its id when it is not among the available sets.
	 *
	 * @param string $tokenSetId The token set id.
	 *
	 * @return string The name.
	 */
	private function previewName(string $tokenSetId): string {
		foreach ($this->services->tokenSets->getAvailableTokenSets() as $tokenSet) {
			if ($tokenSet['id'] === $tokenSetId) {
				return $tokenSet['name'];
			}
		}

		return $tokenSetId;
	}//end previewName()

	/**
	 * Get the settings section identifier.
	 *
	 * @return string The section identifier (theming).
	 *
	 * @spec openspec/specs/admin-settings/spec.md
	 */
	public function getSection(): string {
		return 'theming';
	}//end getSection()

	/**
	 * Get the priority for ordering in the settings menu.
	 *
	 * @return int The priority value (lower = higher priority).
	 *
	 * @spec openspec/specs/admin-settings/spec.md
	 */
	public function getPriority(): int {
		return 50;
	}//end getPriority()

	/**
	 * Get the display name for this delegated settings section.
	 *
	 * Returns null so only the section name is displayed (no sub-name).
	 *
	 * @return string|null The settings display name, or null.
	 *
	 * @spec openspec/specs/admin-settings/spec.md
	 */
	public function getName(): ?string {
		return null;
	}//end getName()

	/**
	 * Get the list of authorized app config keys this setting may modify.
	 *
	 * Returns the nldesign app config keys that admin-delegated users
	 * are allowed to modify through this settings panel.
	 *
	 * @return array<string, string[]> The authorized app config map.
	 *
	 * @spec openspec/specs/admin-settings/spec.md
	 * @spec openspec/specs/upstream-freshness/spec.md
	 * @spec openspec/specs/per-group-theming/spec.md
	 * @spec openspec/specs/marianne-font/spec.md
	 * @spec openspec/specs/platform-properties/spec.md#requirement-theming-can-be-delegated-through-cores-admin-delegation-req-tplat-008
	 */
	public function getAuthorizedAppConfig(): array {
		return [
			Application::APP_ID => [
				'/token_set/',
				'/hide_slogan/',
				'/show_menu_labels/',
				'/workplace_layout/',
				'/brand_stripe/',
				'/navigation_width/',
				'/navigation_active_style/',
				'/brand_stripe_placement/',
				'/brand_stripe_edge/',
				'/workplace_bar_logo/',
				'/login_watermark/',
				'/header_style/',
				'/dark_variants/',
				'/marianne_enabled/',
				'/disabled_apps/',
				'/theming_syncs_total/',
				// Per-group theming mapping (openspec/specs/per-group-theming/spec.md):
				// the ordered group->token-set mapping and its cache-invalidation
				// generation counter.
				'/group_token_sets/',
				'/group_token_sets_generation/',
				// Upstream token freshness — only the two admin-initiated
				// config keys (the opt-in toggle and dismissal state); the
				// job-internal ETag/head-SHA/checked-at/notices keys are never
				// written through this delegated-admin surface.
				'/upstream_freshness_enabled/',
				'/upstream_freshness_dismissed/',
				'/email_footer_org_name/',
				'/email_footer_accessibility_url/',
				'/email_footer_privacy_url/',
			],
		];
	}//end getAuthorizedAppConfig()
	/**
	 * The sets the picker offers: every named shipped set the vocabulary audit
	 * passes, plus the admin's own imports. See {@see TokenSetSelectionPolicy}.
	 *
	 * @return array<int, array<string, mixed>> The selectable token sets.
	 *
	 * @spec openspec/specs/token-sets/spec.md#requirement-only-fully-functional-brands-are-selectable
	 */
	private function selectableTokenSets(): array {
		return (new TokenSetSelectionPolicy())->selectable(
			tokenSets: $this->services->tokenSets,
			config: $this->config,
			appPath: $this->services->tokenSets->getAppPath()
		);
	}//end selectableTokenSets()

}//end class
