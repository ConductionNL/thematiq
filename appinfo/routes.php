<?php

declare(strict_types=1);

// Every unversioned API route is also served under /api/v1/; see ApiPathAliases.
return \OCA\Thematiq\Middleware\Support\ApiPathAliases::withVersionedAliases([
	'routes' => [
		// The OpenAPI document of thematiq's own API, public, served under /api/v1/ too.
		['name' => 'openApi#show', 'url' => '/api/openapi.json', 'verb' => 'GET'],
		// Metrics — served by nldesign's own MetricsController (domain theme
		// metrics: token sets, custom overrides, theming syncs). Admin-only:
		// no #[PublicPage]/#[NoAdminRequired], so the SecurityMiddleware
		// default (admin session required) applies. A Prometheus scraper
		// must authenticate as an admin (e.g. an app password).
		['name' => 'metrics#index', 'url' => '/api/metrics', 'verb' => 'GET'],
		// Health — the `health#index` route name and `/api/health` URL are
		// unchanged, but the leaf HealthController service name is aliased to
		// the OpenRegister AppHost engine's GenericHealthController in
		// Application::register() (ADR-040). The engine reads the
		// observability.health block of src/manifest.json and owns the auth
		// posture (#[PublicPage] + #[NoCSRFRequired]) and the
		// {status, app, version, checks} contract.
		['name' => 'health#index', 'url' => '/api/health', 'verb' => 'GET'],
		// First-time setup (ADR-042 contract, change first-time-setup). Admin only: no
		// #[NoAdminRequired] on SetupController, CSRF on the POST, 423 under a configuration source.
		['name' => 'setup#status', 'url' => '/api/setup/status', 'verb' => 'GET'],
		['name' => 'setup#action', 'url' => '/api/setup/action/{actionId}', 'verb' => 'POST'],

		// Non-admin, read-only token-set catalogue + shared contrast
		// evaluation (app-token-set-selection) — #[NoAdminRequired] on both
		// controller methods (authenticated non-admin user, not
		// #[PublicPage]); deliberately outside the /settings/* prefix this
		// app reserves for admin-gated routes, alongside metrics/health.
		['name' => 'catalog#tokenSets', 'url' => '/api/token-sets', 'verb' => 'GET'],
		// Token deprecations for consuming apps (authoring-token-lifecycle), signed-in users.
		['name' => 'catalog#deprecations', 'url' => '/api/token-deprecations', 'verb' => 'GET'],
		['name' => 'assistantMark#show', 'url' => '/api/assistant-mark', 'verb' => 'GET'],
		// The bell's number for sets with --thematiq-bell-count (workplace-layout), signed-in users.
		['name' => 'bellCount#show', 'url' => '/api/bell-count', 'verb' => 'GET'],
		['name' => 'documentStyle#show', 'url' => '/api/document-style', 'verb' => 'GET'],
		['name' => 'darkLogo#asset', 'url' => '/api/dark-logo', 'verb' => 'GET'],
		['name' => 'documentStyle#asset', 'url' => '/api/document-style/{kind}', 'verb' => 'GET'],
		['name' => 'appBrand#logo', 'url' => '/api/app-brands/{appId}/logo/{size}', 'verb' => 'GET'],
		// The workspace's mobile logo and touch icon, public: a phone fetches the touch icon without a session.
		['name' => 'workspaceIcon#show', 'url' => '/api/workspace-icons/{kind}', 'verb' => 'GET'],
		// A Talk bot's avatar, public: guests in a public conversation see the bots too (openspec/changes/talk-bot-avatars).
		['name' => 'talkBotAvatar#show', 'url' => '/api/talk-bot-avatars/{urlHash}', 'verb' => 'GET'],
		// Token reference of one set, for signed-in users (openspec/specs/token-reference/spec.md).
		['name' => 'tokenReference#show', 'url' => '/api/token-sets/{id}/reference', 'verb' => 'GET'],
		['name' => 'contrast#evaluate', 'url' => '/api/contrast/evaluate', 'verb' => 'POST'],
		// The active set as eighteen shell roles and a logo, for another product
		// that wears this Nextcloud's shell (openspec/specs/shell-tokens).
		// Public (#[PublicPage] + #[NoCSRFRequired] + #[AnonRateLimit]): the
		// reader is a server without a Nextcloud session, and the values are the
		// ones the login page already serves as CSS. A new path, so a warm
		// instance answers 404 until its route cache expires; see the change's
		// design.md for how an administrator gets it live.
		['name' => 'shellToken#show', 'url' => '/api/shell-tokens', 'verb' => 'GET'],

		['name' => 'settings#getAvailableTokenSets', 'url' => '/settings/tokensets', 'verb' => 'GET'],
		['name' => 'settings#setTokenSet', 'url' => '/settings/tokenset', 'verb' => 'POST'],
		// Nextcloud's theme follows every change of set (first-time-setup, REQ-TQFS-013), admin only.
		['name' => 'settings#setCoreThemingFollows', 'url' => '/settings/core-theming-follows', 'verb' => 'POST'],
		// "Update the Nextcloud theme now": the active set once, following left as it is (REQ-ASET-107), admin only.
		['name' => 'settings#applyCoreTheming', 'url' => '/settings/core-theming-apply', 'verb' => 'POST'],
		// Planned token set switches (openspec/specs/scheduled-switch).
		['name' => 'scheduledSwitch#index', 'url' => '/settings/scheduled-switches', 'verb' => 'GET'],
		['name' => 'scheduledSwitch#create', 'url' => '/settings/scheduled-switches', 'verb' => 'POST'],
		['name' => 'scheduledSwitch#cancel', 'url' => '/settings/scheduled-switches/{id}', 'verb' => 'DELETE'],
		['name' => 'settings#setSloganSetting', 'url' => '/settings/slogan', 'verb' => 'POST'],
		['name' => 'layout#save', 'url' => '/settings/layout', 'verb' => 'POST'],
		['name' => 'settings#setPrimaryDrivesComponentsSetting', 'url' => '/settings/primary-drives-components', 'verb' => 'POST'],
		['name' => 'settings#setSaveConfirmSettings', 'url' => '/settings/save-confirmations', 'verb' => 'POST'],
		['name' => 'settings#getThemingValues', 'url' => '/settings/theming', 'verb' => 'GET'],
		['name' => 'settings#updateThemingValues', 'url' => '/settings/theming', 'verb' => 'POST'],
		// Resetting core theming to stock deliberately has NO route of its own:
		// it is `POST /settings/theming` with `reset=1`. Nextcloud caches the
		// route collection per host for an hour, so a brand-new path or verb
		// 404s/405s on every already-warm instance until that expires — measured
		// here as a "failed to apply" toast on a switch that had in fact
		// succeeded. Riding the URL that has existed for releases means the
		// reset works the moment the code lands.
		// Per-app theming exclusion list.
		['name' => 'settings#getAppTheming', 'url' => '/settings/app-theming', 'verb' => 'GET'],
		['name' => 'settings#setAppTheming', 'url' => '/settings/app-theming', 'verb' => 'POST'],
		['name' => 'appBrand#index', 'url' => '/settings/app-brands', 'verb' => 'GET'],
		['name' => 'appBrand#save', 'url' => '/settings/app-brands/{appId}', 'verb' => 'POST'],
		['name' => 'appBrand#remove', 'url' => '/settings/app-brands/{appId}', 'verb' => 'DELETE'],
		['name' => 'appBrand#uploadLogo', 'url' => '/settings/app-brands/{appId}/logo/{size}', 'verb' => 'POST'],
		// The workspace's mobile logo and touch icon (mobile-logo-and-touch-icon), admin-only.
		// The signed-in user's own order of the apps menu (apps-menu-order).
		['name' => 'appMenuOrder#save', 'url' => '/app-menu/order', 'verb' => 'POST'],
		// The signed-in user's pinned apps in the top bar (apps-menu-pins).
		['name' => 'appMenuPins#save', 'url' => '/app-menu/pins', 'verb' => 'POST'],
		// The menu settings (apps-menu-settings): the person's own, and the defaults for everyone.
		['name' => 'appMenuSettings#show', 'url' => '/app-menu/settings', 'verb' => 'GET'],
		['name' => 'appMenuSettings#save', 'url' => '/app-menu/settings', 'verb' => 'POST'],
		['name' => 'appMenuSettings#reset', 'url' => '/app-menu/settings', 'verb' => 'DELETE'],
		['name' => 'appMenuSettings#saveDefaults', 'url' => '/app-menu/defaults', 'verb' => 'POST'],
		['name' => 'appMenuSettings#resetDefaults', 'url' => '/app-menu/defaults', 'verb' => 'DELETE'],
		['name' => 'appMenuSettings#uploadIcon', 'url' => '/app-menu/icons', 'verb' => 'POST'],
		['name' => 'appMenuSettings#icon', 'url' => '/app-menu/icons/{id}', 'verb' => 'GET'],
		// The signed-in person's apps menu tour state (apps-menu-walkthrough), the nextcloud-vue preference contract.
		['name' => 'preferences#show', 'url' => '/api/preferences/{key}', 'verb' => 'GET'],
		['name' => 'preferences#update', 'url' => '/api/preferences/{key}', 'verb' => 'PUT'],
		['name' => 'workspaceIcon#index', 'url' => '/settings/workspace-icons', 'verb' => 'GET'],
		['name' => 'workspaceIcon#upload', 'url' => '/settings/workspace-icons/{kind}', 'verb' => 'POST'],
		['name' => 'workspaceIcon#remove', 'url' => '/settings/workspace-icons/{kind}', 'verb' => 'DELETE'],
		['name' => 'talkBotAvatar#index', 'url' => '/settings/talk-bot-avatars', 'verb' => 'GET'],
		['name' => 'talkBotAvatar#upload', 'url' => '/settings/talk-bot-avatars/{urlHash}', 'verb' => 'POST'],
		['name' => 'talkBotAvatar#remove', 'url' => '/settings/talk-bot-avatars/{urlHash}', 'verb' => 'DELETE'],
		// Upstream token freshness (opt-in daily background job status + dismissal).
		['name' => 'settings#getUpstreamFreshness', 'url' => '/settings/upstream-freshness', 'verb' => 'GET'],
		['name' => 'settings#setUpstreamFreshness', 'url' => '/settings/upstream-freshness', 'verb' => 'POST'],
		['name' => 'settings#dismissUpstreamNotice', 'url' => '/settings/upstream-freshness/dismiss', 'verb' => 'POST'],
		// Theme gallery (opt-in index of house styles; openspec/specs/theme-gallery/spec.md).
		['name' => 'gallery#index', 'url' => '/settings/gallery', 'verb' => 'GET'],
		['name' => 'gallery#setEnabled', 'url' => '/settings/gallery', 'verb' => 'POST'],
		['name' => 'gallery#install', 'url' => '/settings/gallery/{id}/install', 'verb' => 'POST'],
		// The playground's own components (authoring-own-markup-preview), admin-only.
		['name' => 'ownComponent#list', 'url' => '/settings/playground/components', 'verb' => 'GET'],
		['name' => 'ownComponent#save', 'url' => '/settings/playground/components', 'verb' => 'POST'],
		['name' => 'ownComponent#delete', 'url' => '/settings/playground/components/{slug}', 'verb' => 'DELETE'],
		// Own tokens and token deprecations (authoring-token-lifecycle), admin-only.
		['name' => 'ownToken#list', 'url' => '/settings/tokens/own', 'verb' => 'GET'],
		['name' => 'ownToken#create', 'url' => '/settings/tokens/own', 'verb' => 'POST'],
		['name' => 'ownToken#update', 'url' => '/settings/tokens/own/{name}', 'verb' => 'PUT'],
		['name' => 'ownToken#delete', 'url' => '/settings/tokens/own/{name}', 'verb' => 'DELETE'],
		['name' => 'tokenDeprecation#list', 'url' => '/settings/tokens/deprecations', 'verb' => 'GET'],
		['name' => 'tokenDeprecation#save', 'url' => '/settings/tokens/deprecations', 'verb' => 'POST'],
		['name' => 'tokenDeprecation#adopt', 'url' => '/settings/tokens/deprecations/adopt', 'verb' => 'POST'],
		['name' => 'tokenDeprecation#delete', 'url' => '/settings/tokens/deprecations/{token}', 'verb' => 'DELETE'],
		['name' => 'overrides#getOverrides', 'url' => '/settings/overrides', 'verb' => 'GET'],
		['name' => 'overrides#setOverrides', 'url' => '/settings/overrides', 'verb' => 'POST'],
		// Import/export.
		// Freeform custom CSS — admin-authored arbitrary rules, sanitised
		// server-side before persisting. Separate from the token overrides
		// above: different trust profile, different audit actions.
		['name' => 'customCss#getCustomCss', 'url' => '/settings/custom-css', 'verb' => 'GET'],
		['name' => 'customCss#setCustomCss', 'url' => '/settings/custom-css', 'verb' => 'POST'],
		['name' => 'overrides#exportOverrides', 'url' => '/settings/overrides/export', 'verb' => 'GET'],
		['name' => 'overrides#importOverrides', 'url' => '/settings/overrides/import', 'verb' => 'POST'],
		// Token set preview for apply dialog.
		['name' => 'settings#getTokenSetPreview', 'url' => '/settings/tokenset-preview/{tokenSetId}', 'verb' => 'GET'],
		// Stylesheet layer manifest — which <link>/<style> elements a set puts
		// on a page, in cascade order, so the admin panel can swap sets on the
		// page it is on without a reload (apply-without-reload).
		['name' => 'layer#getStylesheets', 'url' => '/settings/tokenset-stylesheets/{tokenSetId}', 'verb' => 'GET'],
		// Custom token set upload lifecycle.
		['name' => 'customTokenSet#upload', 'url' => '/settings/tokensets/upload', 'verb' => 'POST'],
		['name' => 'brandForm#inputs', 'url' => '/settings/tokensets/from-colours', 'verb' => 'GET'],
		['name' => 'brandForm#create', 'url' => '/settings/tokensets/from-colours', 'verb' => 'POST'],
		['name' => 'customTokenSet#list', 'url' => '/settings/tokensets/custom', 'verb' => 'GET'],
		// Multi-brand token sources (authoring-multi-brand-token-source), admin-only.
		['name' => 'tokenSource#list', 'url' => '/settings/tokensets/sources', 'verb' => 'GET'],
		['name' => 'tokenSource#update', 'url' => '/settings/tokensets/sources/{sourceId}', 'verb' => 'POST'],
		// Any token set as a W3C Design Tokens (DTCG) download (authoring-dtcg-export), admin-only.
		['name' => 'dtcgExport#export', 'url' => '/settings/tokensets/{id}/dtcg', 'verb' => 'GET'],
		// A set's licence, and the confirmation an administrator gives before a
		// restricted set can be applied (token-set-licences), admin-only.
		// The login page's widget grid per set (openspec/changes/login-widget-grid), administrators only.
		['name' => 'loginGrid#show', 'url' => '/settings/login-grid/{id}', 'verb' => 'GET'],
		['name' => 'loginGrid#update', 'url' => '/settings/login-grid/{id}', 'verb' => 'PUT'],
		['name' => 'loginGrid#destroy', 'url' => '/settings/login-grid/{id}', 'verb' => 'DELETE'],
		['name' => 'tokenSetLicence#index', 'url' => '/settings/tokensets/licences', 'verb' => 'GET'],
		['name' => 'tokenSetLicence#show', 'url' => '/settings/tokensets/{id}/licence', 'verb' => 'GET'],
		['name' => 'tokenSetLicence#confirm', 'url' => '/settings/tokensets/{id}/licence/confirmation', 'verb' => 'POST'],
		['name' => 'tokenSetLicence#withdraw', 'url' => '/settings/tokensets/{id}/licence/confirmation', 'verb' => 'DELETE'],
		// Any token set as the OpenProject plugin's set file (openproject-set-file), admin-only.
		['name' => 'openProjectSetFile#export', 'url' => '/settings/tokensets/{id}/set-file', 'verb' => 'GET'],
		['name' => 'customTokenSet#export', 'url' => '/settings/tokensets/custom/{id}/export', 'verb' => 'GET'],
		['name' => 'customTokenSet#delete', 'url' => '/settings/tokensets/custom/{id}', 'verb' => 'DELETE'],
		// Active-configuration WCAG contrast compliance evidence report (download).
		['name' => 'settings#complianceReport', 'url' => '/settings/compliance-report', 'verb' => 'GET'],
		// Custom font upload lifecycle (admin-only).
		['name' => 'font#upload', 'url' => '/settings/fonts/upload', 'verb' => 'POST'],
		['name' => 'font#list', 'url' => '/settings/fonts', 'verb' => 'GET'],
		// Assign a bundled font from the approved library to a role (no upload).
		['name' => 'font#library', 'url' => '/settings/fonts/library', 'verb' => 'GET'],
		['name' => 'font#assignLibrary', 'url' => '/settings/fonts/library', 'verb' => 'POST'],
		['name' => 'font#unassignLibrary', 'url' => '/settings/fonts/library/{role}', 'verb' => 'DELETE'],
		['name' => 'font#delete', 'url' => '/settings/fonts/{id}', 'verb' => 'DELETE'],
		// Font serving — deliberately public (#[PublicPage] + #[NoCSRFRequired]
		// on FontController::serve()/css()): CSS `url()` font loads carry no
		// CSRF token and must also work on the pre-login page before any
		// session exists.
		['name' => 'font#serve', 'url' => '/fonts/{id}.woff2', 'verb' => 'GET'],
		['name' => 'font#css', 'url' => '/fonts/css', 'verb' => 'GET'],
		// Icon by name from the active pack. Public for the same reason as the
		// font routes: an <img> or CSS url() load carries no CSRF token.
		// IconController::show() is the caller of DesignSystemService::resolveIconPath().
		['name' => 'icon#show', 'url' => '/icons/{name}', 'verb' => 'GET'],
		// Runtime files (overrides, custom CSS, uploaded sets, captured images),
		// kept in app data so the signed app directory stays as shipped.
		// Public for the same reason as the font routes; the name must pass
		// RuntimeFileNames::isAllowed() (RuntimeFileController::serve()).
		['name' => 'runtimeFile#serve', 'url' => '/runtime/{name}', 'verb' => 'GET', 'requirements' => ['name' => '.+']],
		// Theming audit trail — admin-only (AuthorizedAdminSetting), no
		// #[PublicPage]/#[NoAdminRequired].
		['name' => 'audit#list', 'url' => '/settings/audit', 'verb' => 'GET'],
		['name' => 'audit#export', 'url' => '/settings/audit/export', 'verb' => 'GET'],
		// Kept configuration versions (openspec/specs/theme-versions/spec.md), admin-only.
		['name' => 'audit#versions', 'url' => '/settings/versions', 'verb' => 'GET'],
		['name' => 'audit#previewVersion', 'url' => '/settings/versions/{id}/preview', 'verb' => 'POST'],
		['name' => 'audit#restoreVersion', 'url' => '/settings/versions/{id}/restore', 'verb' => 'POST'],
		// Email template theming — admin toggle + compliance footer config.
		['name' => 'settings#getEmailTheming', 'url' => '/settings/email-theming', 'verb' => 'GET'],
		['name' => 'settings#setEmailTheming', 'url' => '/settings/email-theming', 'verb' => 'POST'],
		// Dark-mode variants — instance-wide admin toggle (openspec/specs/dark-mode/spec.md).
		['name' => 'settings#getDarkVariants', 'url' => '/settings/dark-variants', 'verb' => 'GET'],
		['name' => 'settings#setDarkVariants', 'url' => '/settings/dark-variants', 'verb' => 'POST'],
		// Marianne (French State typeface) admin acknowledgement gate — default
		// off; enabling it is the operator's affirmation of French-state
		// eligibility (openspec/specs/marianne-font/spec.md).
		['name' => 'settings#getMarianneEnabled', 'url' => '/settings/marianne', 'verb' => 'GET'],
		['name' => 'settings#setMarianneEnabled', 'url' => '/settings/marianne', 'verb' => 'POST'],
		// Complete configuration bundle (config-portability) — OTAP promotion
		// download/upload, admin-only (AuthorizedAdminSetting).
		['name' => 'configBundle#export', 'url' => '/settings/config/export', 'verb' => 'GET'],
		['name' => 'configBundle#import', 'url' => '/settings/config/import', 'verb' => 'POST'],
		['name' => 'configSource#status', 'url' => '/settings/config-source', 'verb' => 'GET'],
		// Theme preview ("proefdraaien") — per-session token set trial before
		// instance-wide publish. Admin-only (AuthorizedAdminSetting), no
		// #[PublicPage]/#[NoAdminRequired].
		['name' => 'preview#start', 'url' => '/settings/preview', 'verb' => 'POST'],
		['name' => 'preview#discard', 'url' => '/settings/preview', 'verb' => 'DELETE'],
		['name' => 'preview#publish', 'url' => '/settings/preview/publish', 'verb' => 'POST'],
		// Group theming — group-to-token-set mapping (multi-tenant huisstijl).
		['name' => 'settings#getGroupTheming', 'url' => '/settings/group-theming', 'verb' => 'GET'],
		['name' => 'settings#setGroupTheming', 'url' => '/settings/group-theming', 'verb' => 'POST'],
		['name' => 'assistantMark#settings', 'url' => '/settings/assistant-mark', 'verb' => 'GET'],
		['name' => 'assistantMark#save', 'url' => '/settings/assistant-mark', 'verb' => 'POST'],
		['name' => 'myGroups#index', 'url' => '/api/my-groups/house-style', 'verb' => 'GET'],
		['name' => 'myGroups#update', 'url' => '/api/my-groups/{group}/house-style', 'verb' => 'POST'],
		['name' => 'documentStyle#settings', 'url' => '/settings/document-style', 'verb' => 'GET'],
		['name' => 'documentStyle#saveFooter', 'url' => '/settings/document-style', 'verb' => 'POST'],
		['name' => 'documentStyle#upload', 'url' => '/settings/document-style/{kind}', 'verb' => 'POST'],
		['name' => 'documentStyle#remove', 'url' => '/settings/document-style/{kind}', 'verb' => 'DELETE'],
		['name' => 'darkLogo#save', 'url' => '/settings/dark-logo', 'verb' => 'POST'],
		['name' => 'darkLogo#upload', 'url' => '/settings/dark-logo/file', 'verb' => 'POST'],
	],
]);
