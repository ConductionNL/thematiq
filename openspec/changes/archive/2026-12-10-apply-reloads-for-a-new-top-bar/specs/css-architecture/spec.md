## MODIFIED Requirements

### Requirement: Stylesheet Manifest Endpoint
The app MUST expose `GET /settings/tokenset-stylesheets/{tokenSetId}` (admin-only, read-only, no side effects) answering `{tokenSet, designSystem, layers, layout, topBarScripts}`. `layers` is the set-dependent list for that set resolved to `{layer, kind: "file", href}` or `{layer, kind: "inline", id, css}` entries, in cascade order, plus the custom-font link when the design system reads token variables and fonts exist. `layout` is the set's resolved layout. `topBarScripts` lists the groups of scripts that build Thematiq's top bar, as `{scripts, loads}`: the light layout's script, then the workplace header's and the apps menu's. The names MUST come from the constants the services that add them load (`HeaderUserService::LIGHT_LAYOUT_SCRIPT`, `HeaderUserService::HEADER_SCRIPTS`, `AppMenuService::SCRIPTS`), and `loads` MUST be true exactly when a page with the set has the stylesheet those services add the group with (`workplace-layout`, `header-workplace`).

#### Scenario: Manifest equals the injected set layers
@e2e exclude Pure service logic — PHPUnit on CssInjectionService
- GIVEN the same configuration as the page render
- WHEN `getStylesheetManifest('rijkshuisstijl')` is called
- THEN its `file` layers, reduced to their path under `css/`, MUST equal the files `inject()` emitted minus the set-independent ones, in the same order
- AND every `file` href MUST carry `?v=<installed app version>`
- AND the inline layer MUST carry `id` `nldesign-logo-url`

#### Scenario: The manifest names the top-bar scripts the set loads
@e2e exclude Pure service logic — PHPUnit CssInjectionServiceTest::testTheManifestNamesTheTopBarScriptsTheSetLoads
- GIVEN a set with the light layout and the workplace header style
- WHEN its manifest is built
- THEN `topBarScripts` MUST be `[{scripts: ["workplace-apps"], loads: true}, {scripts: ["header-user", "header-brand", "header-create", "header-bell", "dialogs/menu-settings-dialog", "app-menu"], loads: true}]`
- AND for a set with the light layout under Nextcloud's own header, only the first group MUST load
- AND for a set that names no layout, neither group MUST load

#### Scenario: Stock Nextcloud has an empty manifest
@e2e exclude Pure service logic — PHPUnit on CssInjectionService
- GIVEN the set `nextcloud` (design system `none`)
- WHEN its manifest is requested
- THEN `layers` MUST be `[]`, so a client switching to stock removes every Thematiq layer

#### Scenario: Unknown set
- GIVEN an id `TokenSetService::isValidTokenSet()` rejects
- WHEN the endpoint is called
- THEN the response MUST be HTTP 404 and nothing MUST be computed for it
