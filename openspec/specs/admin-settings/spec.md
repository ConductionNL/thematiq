---
status: done
reviewed_date: 2026-02-28
enriched_date: 2026-03-20
---

# Admin Settings Specification

## Purpose
Defines the admin settings panel for the NL Design app. The settings panel is located in Nextcloud's administration area under the Theming section. It provides controls for selecting the active token set, toggling the hide slogan feature, toggling show menu labels, and previewing the selected theme. The UI is built with vanilla PHP templates and vanilla JavaScript (no Vue or webpack). Additionally, the panel hosts the token editor for customizing individual Nextcloud CSS tokens, and triggers the theming sync dialog when a token set with theming metadata is selected.

## Requirements

### Requirement: Settings Panel Registration
The admin settings panel MUST be registered in the Nextcloud Theming section with a defined priority.

#### Scenario: Settings panel appears in admin area
@e2e exclude the section and the priority 50 are proven in phpunit, the rendered section heading is not; phpunit tests/Unit/Settings/AdminDelegationTest.php::testThePanelSitsInTheThemingSection
- GIVEN the nldesign app is enabled
- WHEN the admin navigates to Settings -> Administration -> Theming
- THEN a "Thematiq" section MUST appear
- AND it MUST have priority 50 (via `Admin::getPriority()`)
- AND it MUST be in the `theming` section (via `Admin::getSection()`)

#### Scenario: Settings panel position relative to Nextcloud theming
- GIVEN Nextcloud's built-in theming settings have default priority
- WHEN the admin views the Theming settings page
- THEN the NL Design section MUST appear below the default Nextcloud theming section
- AND both sections MUST be independently scrollable

#### Scenario: Settings panel is absent when app is disabled
@e2e exclude no UI to drive when the app is off; asserted by phpunit:OCA\Thematiq\Tests\Unit\AppInfo\AdminSettingsRegistrationTest::testEveryAdminPanelIsDeclaredInInfoXmlAndImplementsASettingsInterface and ::testNoCodePathRegistersAPanelOutsideInfoXml (the panel exists only as an info.xml declaration, which Nextcloud reads for enabled apps, and no code or legacy app.php registers it another way; seen red with the Admin declaration removed and with an app.php added)
- GIVEN the nldesign app is not enabled
- WHEN the admin navigates to Settings -> Administration -> Theming
- THEN the "Thematiq" section MUST NOT appear
- AND no nldesign CSS MUST be injected into the page

### Requirement: Template Response and Parameters
The settings form MUST return a `TemplateResponse` with all required parameters for the admin template.
@e2e exclude no UI: the TemplateResponse name and the parameters and defaults it hands the template are server internals, not page state.

#### Scenario: Settings panel loads template with all parameters
@e2e exclude the form is a PHP method answering a template response; PHPUnit tests/Unit/Settings/AdminPanelTemplateTest.php::testTheFormIsTheAdminTemplateWithItsParameters asserts the settings/admin template and the tokenSets, currentTokenSet, hideSlogan and showMenuLabels parameters
- GIVEN the admin opens the NL Design settings panel
- WHEN `Admin::getForm()` is called
- THEN it MUST return a `TemplateResponse` for `settings/admin`
- AND the template parameters MUST include `tokenSets` (array of all available token sets from `TokenSetService::getAvailableTokenSets()`)
- AND the template parameters MUST include `currentTokenSet` (string, current active token set id, default `'nextcloud'`)
- AND the template parameters MUST include `hideSlogan` (boolean, from IConfig `hide_slogan` compared with `=== '1'`)
- AND the template parameters MUST include `showMenuLabels` (boolean, the administrator's effective `menu.topBarTitles`)

#### Scenario: Token sets include design system metadata
- GIVEN `Admin::getForm()` retrieves token sets
- WHEN the `tokenSets` parameter is populated
- THEN each token set object MUST have `id`, `name`, `description`, and `design_system` fields
- AND token sets with theming metadata MUST include the `theming` object

#### Scenario: Default values for fresh installation
@e2e exclude a fresh install cannot be recreated on the shared e2e instance; PHPUnit tests/Unit/Settings/AdminPanelTemplateTest.php::testAFreshInstallStartsOnNextcloudWithBothSwitchesOff
- GIVEN nldesign is freshly installed with no configuration
- WHEN `Admin::getForm()` is called
- THEN `currentTokenSet` MUST be `'nextcloud'`
- AND `hideSlogan` MUST be `false`
- AND `showMenuLabels` MUST be `false`

### Requirement: Token Set Selector Dropdown
The settings panel MUST provide a searchable dropdown for selecting the active design token set from the SELECTABLE sets — the fully functional brands, plus the sets an instance is already using. See the token-sets spec, "Only Fully Functional Brands Are Selectable": the catalogue is unchanged and still holds every shipped set, but a brand that does not declare the vocabulary the design system reads is not offered for selection.

#### Scenario: Dropdown populated with token sets
- GIVEN the settings panel is loaded
- AND the selectable sets have been resolved (`TokenSetService::getSelectableTokenSets()`)
- WHEN the dropdown renders
- THEN it MUST be a `<select>` element with id `nldesign-token-set-select`
- AND it MUST contain an `<option>` for each SELECTABLE token set, and none for a set that is not selectable
- AND each option MUST show the token set `name` as display text
- AND each option MUST use the token set `id` as the `value` attribute
- AND each option MUST include a `data-design-system` attribute with the design system id
- AND the currently active token set MUST have the `selected` attribute

#### Scenario: Admin selects a different token set
@e2e exclude changing the instance-wide set re-themes every other test on the shared instance; tests/vitest/admin-core-theming-follows.spec.js (vitest, 'a different set from the dropdown is saved') drives admin.js from the dropdown and asserts the POST body, the repainted preview and the theming sync dialog; tests/Unit/Service/ActiveTokenSetServiceTest.php::testSwitchStoresAuditsAndReturnsThePreviousSet covers the stored value.
- GIVEN the admin changes the dropdown to "Gemeente Amsterdam"
- WHEN the selection is saved (via JavaScript calling `POST /apps/thematiq/settings/tokenset`)
- THEN the active token set MUST be updated in IConfig
- AND the preview box MUST update to reflect the new token set's colors
- AND if the selected token set has theming metadata, the theming sync dialog MUST be triggered

#### Scenario: Token set with stock Nextcloud design system
@e2e tests/e2e/spec-coverage/admin-settings-panel.spec.ts
- GIVEN the admin selects the "Nextcloud" token set (design_system: "none")
- WHEN the selection is saved
- THEN no nldesign design system stylesheets MUST be loaded
- AND Nextcloud's default theming MUST be preserved
- AND a badge indicating "Stock Nextcloud" MUST appear next to the dropdown

#### Scenario: Dropdown label is associated with select
- GIVEN the settings panel renders
- THEN a `<label>` with text "Design token set" (localized) MUST have `for="nldesign-token-set-select"`
- AND this MUST satisfy WCAG AA form labeling requirements (SC 1.3.1)

#### Scenario: Design system badge updates on selection
- GIVEN the admin selects a token set with design_system "nldesign"
- WHEN the dropdown change event fires
- THEN the `#nldesign-design-system-badge` element MUST update to show the design system name

### Requirement: Live Preview Box
The settings panel MUST include a preview box that shows the visual effect of the selected token set.

#### Scenario: Preview box renders with token set colors
- GIVEN the settings panel is loaded
- WHEN the preview section renders
- THEN it MUST show a preview header bar (colored based on the token set)
- AND it MUST show a "Primary Button" styled with the token set's primary colors
- AND it MUST show a "Secondary Button" styled with the token set's secondary colors
- AND the preview MUST be contained in a `.nldesign-preview-box` element

#### Scenario: Preview updates on token set change
@e2e tests/e2e/spec-coverage/admin-settings-panel.spec.ts
- GIVEN the admin selects a different token set from the dropdown
- WHEN the JavaScript handles the change event
- THEN the preview box MUST update its colors to reflect the newly selected token set
- AND the update MUST happen without a full page reload

#### Scenario: Preview reflects Rijkshuisstijl defaults for unknown sets
@e2e exclude a pure function of the set's manifest entry; tests/vitest/tokenTransforms.spec.js (vitest, 'falls back to a neutral dark when there is no theming metadata') asserts the fallback, and admin.js calls the same helper (its inline copy mirrors it).
- GIVEN the admin selects a token set whose manifest entry carries no `theming.primary_color`
  (the hardcoded `tokenSetColors` map is gone; the preview reads each set's own theming)
- WHEN the preview renders
- THEN it MUST fall back to a neutral dark primary (`#333333`, hover 10% darker) with `#ffffff`
  text, not to any one organisation's colour (the title keeps its old name so the scenario id
  stays stable)

#### Scenario: The preview shows the app shell navigation
@e2e exclude covered by tests/vitest/adminPreviewAppShell.spec.js (vitest): the markup of the App stage, the active entry's fill and the variables that repaint the bar and the navigation together
- GIVEN the settings panel is loaded with the App view of the preview
- WHEN the preview section renders
- THEN it MUST show a header bar with the logo, the app entries and the account glyphs
- AND it MUST show a navigation list of labelled entries under captions
- AND the selected navigation entry MUST be filled with the set's primary colour and labelled in its paired text colour
- AND a change of token set MUST repaint the header bar and the navigation together

### Requirement: Hide Slogan Checkbox
The settings panel MUST include a checkbox to toggle the hide slogan feature.

#### Scenario: Checkbox reflects enabled state
- GIVEN the hide slogan setting is enabled (value `'1'` in IConfig)
- WHEN the settings panel loads
- THEN the `#nldesign-hide-slogan` checkbox MUST be checked
- AND the checkbox MUST have `class="checkbox"` for Nextcloud styling

#### Scenario: Checkbox reflects disabled state
@e2e tests/e2e/spec-coverage/admin-settings-head-and-links.spec.ts
- GIVEN the hide slogan setting is disabled (value `'0'` in IConfig)
- WHEN the settings panel loads
- THEN the `#nldesign-hide-slogan` checkbox MUST NOT be checked

#### Scenario: Checkbox label text and accessibility
- GIVEN the settings panel renders
- THEN the checkbox label MUST read "Hide the Nextcloud slogan on the login page" (localized via `$l->t()`)
- AND the label MUST have `for="nldesign-hide-slogan"` to associate with the input
- AND this MUST satisfy WCAG AA SC 1.3.1 (Info and Relationships)

#### Scenario: Checkbox change triggers API call
@e2e exclude covered by tests/vitest/adminSloganSave.spec.js::the hide-slogan checkbox posts the choice as a boolean when it changes and tests/vitest/adminSloganSave.spec.js::the hide-slogan checkbox confirms only after the server said ok, and reports a refusal (vitest)
- GIVEN the admin toggles the hide slogan checkbox
- WHEN the change event fires
- THEN JavaScript MUST call `POST /apps/nldesign/settings/slogan` with `hideSlogan` as a boolean
- AND the response MUST be checked for success before confirming the change

### Requirement: Show Menu Labels Checkbox
The Menu card of Layout and options MUST have the switch "Show titles in the top bar"
(`role="switch"`, with its help text) in place of the former checkbox "Show text labels in app menu
(hide icons)". It MUST be checked from the administrator's effective `menu.topBarTitles`. Toggling it
MUST save at once through `POST /apps/thematiq/app-menu/defaults` with `{topBarTitles}` only, say
"Saved" in the page's polite live region, and on a failure say why in an alert and set the switch
back. The change MUST be listed among the changes in this session.

#### Scenario: Checkbox reflects enabled state (show Menu Labels Checkbox)
@e2e exclude the template is read as source and the setting through its service; covered by tests/Unit/Templates/AdminTopBarTitlesSwitchTest.php::testTheSwitchIsCheckedWhenTheSettingIsOn (phpunit)
- GIVEN the administrator's `menu.topBarTitles` is true
- WHEN the settings panel loads
- THEN "Show titles in the top bar" MUST be checked

#### Scenario: Checkbox reflects disabled state (show Menu Labels Checkbox)
@e2e exclude the template is read as source and the setting through its service; covered by tests/Unit/Templates/AdminTopBarTitlesSwitchTest.php::testTheSwitchIsNotCheckedWhenNothingIsStored (phpunit)
- GIVEN no `menu.topBarTitles` is stored
- WHEN the settings panel loads
- THEN "Show titles in the top bar" MUST NOT be checked

#### Scenario: Checkbox label text and accessibility (show Menu Labels Checkbox)
@e2e exclude the template is read as source; covered by tests/Unit/Templates/AdminTopBarTitlesSwitchTest.php::testTheSwitchIsATranslatedSwitchTiedToItsHelpText and tests/Unit/Templates/AdminTopBarTitlesSwitchTest.php::testTheFormerWordingIsGone (phpunit), seen failing when the switch role was removed
- GIVEN the settings panel renders
- THEN the switch MUST read "Show titles in the top bar" (localized via `$l->t()`) with `role="switch"`
- AND its help text MUST be its description
- AND the former text "Show text labels in app menu (hide icons)" MUST NOT be on the page

#### Scenario: Checkbox change triggers API call (show Menu Labels Checkbox)
@e2e exclude the request and the live region are asserted without a browser; covered by tests/vitest/adminLayoutTopBarTitles.spec.js::saves topBarTitles alone for everyone through the menu defaults on Save and says Saved (vitest)
- GIVEN the administrator toggles "Show titles in the top bar" on
- WHEN the change is saved
- THEN `POST /apps/thematiq/app-menu/defaults` MUST be called with `{topBarTitles: true}`
- AND the live region MUST say "Saved"

### Requirement: External Documentation Links
The settings panel MUST include external links to relevant documentation with proper security attributes.

#### Scenario: Documentation link rendered
- GIVEN the settings panel is loaded
- WHEN the header section renders
- THEN it MUST contain an anchor tag with id `nldesign-doc-link` linking to the documentation of the active token set's design system
- AND the link MUST have `target="_blank"` and `rel="noopener noreferrer"` for security
- AND the link text MUST read "Documentation" (localized via `p($l->t())`)
- AND the link MUST include a `span.icon-link-external` visual indicator

#### Scenario: NL Design System info link rendered
- GIVEN the settings panel is loaded
- WHEN the info section renders
- THEN it MUST contain an anchor tag linking to `https://nldesignsystem.nl/`
- AND the link MUST have `target="_blank"` and `rel="noopener noreferrer"` for security
- AND the link text MUST read "Learn more about NL Design System" (localized) with an arrow indicator

#### Scenario: Links open in new tab without security risk
@e2e tests/e2e/spec-coverage/admin-settings-external-links.spec.ts
- GIVEN the admin clicks any external link in the settings panel
- WHEN the link opens
- THEN `rel="noopener noreferrer"` MUST prevent the opened page from accessing `window.opener`
- AND `target="_blank"` MUST open in a new tab/window

### Requirement: Documentation Link Follows the Design System
The header's Documentation link MUST point at the documentation of the design system the admin
works with, never at another design system's docs. Each design system MAY name its documentation in
`documentation_url` in `design-systems.json`; `Admin::getForm()` MUST
derive one https URL per design system and MUST fall back to the app's own documentation
(`https://thematiq.conduction.nl`) for a design system that names none or names a non-https URL.
`Admin::getForm()` MUST render the link for the current token set's design system as the
`documentationUrl` template parameter and MUST publish the full map as the `designSystemDocs`
initial-state key. `js/admin.js` MUST update the link's href when the token set dropdown changes to
a set of another design system. The section heading MUST read "Thematiq", not a design system name.

#### Scenario: The link opens the docs of the active design system
@e2e exclude the link target is computed by the form; PHPUnit tests/Unit/Settings/AdminInitialStateTest.php::testTheDocumentationLinkFollowsTheDesignSystem asserts lasuite gives the cunningham docs and nldesign gives nldesignsystem.nl
- GIVEN the active token set belongs to the `lasuite` design system
- WHEN the settings panel renders
- THEN the Documentation link MUST point at `https://github.com/suitenumerique/cunningham`
- AND a token set of the `nldesign` design system MUST get `https://nldesignsystem.nl`

#### Scenario: The link follows the dropdown
@e2e exclude the dropdown is a control of the admin script in jsdom; vitest tests/vitest/admin-doc-link.spec.js::follows the dropdown to the docs of the picked design system
- GIVEN the settings panel shows an `nldesign` token set
- WHEN the admin picks a token set of the `lasuite` design system in the dropdown
- THEN the Documentation link's href MUST change to the lasuite documentation without a reload

#### Scenario: A design system without docs of its own
@e2e exclude covered by tests/Unit/Settings/AdminInitialStateTest.php::testTheDocumentationLinkFollowsTheDesignSystem (phpunit)
- GIVEN a design system with no `documentation_url`, or one that is not https
- WHEN the documentation links are resolved
- THEN its link MUST be `https://thematiq.conduction.nl`

### Requirement: Vanilla Implementation (No Vue)
The admin settings MUST be implemented using vanilla PHP templates and vanilla JavaScript without Vue, webpack, or any frontend build step.
@e2e exclude no browser-observable behaviour: which template type and build tooling the page uses is an architecture rule read from the code.

#### Scenario: Template is plain PHP
@e2e exclude covered by tests/Unit/Settings/AdminPanelTemplateTest.php::testTheTemplateIsPlainPhpWithNoVueMountPoint (phpunit)
- GIVEN the settings template at `templates/settings/admin.php`
- WHEN the template is loaded
- THEN it MUST use `script('nldesign', 'admin')` to load vanilla JS
- AND it MUST use `style('nldesign', 'admin')` to load admin-specific CSS
- AND it MUST NOT reference any webpack bundles or Vue components
- AND it MUST NOT use `<div id="app">` or Vue mounting points

#### Scenario: XSS prevention via output escaping
@e2e exclude covered by tests/Unit/Settings/AdminPanelTemplateTest.php::testTheTemplatePrintsNothingUnescaped and tests/Unit/Settings/AdminInitialStateTest.php::testTemplateShipsNoServerDataAttributes (phpunit)
- GIVEN dynamic values are rendered in the template
- WHEN server values are output into the template
- THEN `p()` MUST be used for every individual value output (escapes HTML)
- AND structured server data MUST NOT be hand-encoded into an attribute at all — it travels via initial state, which owns its own encoding
- AND localized strings MUST use `p($l->t(...))` for safe output

#### Scenario: No build step required
@e2e exclude a source invariant of the template; PHPUnit tests/Unit/Settings/AdminPanelTemplateTest.php::testTheTemplateIsPlainPhpWithNoVueMountPoint asserts the vanilla admin script and style and no Vue mount point or webpack
- GIVEN a developer modifies the admin template or JavaScript
- WHEN they want to test the changes
- THEN the changes MUST take effect immediately without running any build command
- AND no `node_modules/`, `package.json`, or webpack config MUST be required for the admin UI

### Requirement: Admin-Only Access Control
All settings endpoints and the settings panel MUST be restricted to administrators.

#### Scenario: Settings panel restricted to admin
@e2e tests/e2e/spec-coverage/admin-settings-panel.spec.ts
- GIVEN a non-admin user navigates to the admin settings area
- WHEN Nextcloud checks the `ISettings` implementation
- THEN the NL Design settings panel MUST NOT be visible to non-admin users

#### Scenario: API endpoints restricted to admin via annotation
@e2e tests/e2e/spec-coverage/admin-settings-restricted.spec.ts
- GIVEN the `@AuthorizedAdminSetting(settings=OCA\Thematiq\Settings\Admin)` annotation on all controller methods
- WHEN a non-admin user calls any `/settings/*` endpoint
- THEN the request MUST be rejected with an appropriate error response
- AND no configuration changes MUST be persisted

#### Scenario: Admin with valid session can access all endpoints
- GIVEN an admin user is authenticated with a valid session
- WHEN any `/settings/*` endpoint is called
- THEN the request MUST be processed normally
- AND the response MUST include the expected data

### Requirement: Token Editor Panel Integration
The settings panel MUST include a mount point for the token editor that allows customizing individual Nextcloud CSS tokens.

#### Scenario: Token editor mount point rendered
@e2e exclude the mount point is in the template source; PHPUnit tests/Unit/Settings/AdminPanelTemplateTest.php::testTheTokenEditorMountPointCarriesALoadingLine asserts the div and its localized loading line
- GIVEN the settings panel is loaded
- WHEN the template renders
- THEN a `<div id="nldesign-token-editor">` element MUST be present
- AND it MUST have a loading indicator text "Loading token editor..." (localized)
- AND the JavaScript MUST populate this element with the token editor UI on page load

#### Scenario: Token editor loads override data from API
@e2e tests/e2e/spec-coverage/admin-settings-panel.spec.ts
- GIVEN the settings panel loads and JavaScript initializes
- WHEN the token editor mounts
- THEN it MUST call `GET /apps/nldesign/settings/overrides` to fetch the registry, tabs, and current overrides
- AND it MUST render a tabbed interface for browsing tokens by category

#### Scenario: Token editor saves changes via API
@e2e tests/e2e/spec-coverage/admin-settings-panel.spec.ts
- GIVEN the admin modifies a token value in the editor
- WHEN the save action is triggered
- THEN it MUST call `POST /apps/nldesign/settings/overrides` with the updated overrides map
- AND the response MUST confirm success before applying changes

### Requirement: Settings Hint Text
The settings panel MUST include instructional text explaining the purpose of the controls.

#### Scenario: Settings hint rendered
- GIVEN the settings panel is loaded
- WHEN the General tab renders
- THEN the version card MUST hold the "Version information" title with the lead "About this installation of Thematiq.", the environment chip right of the title when the server declares an environment, and the rows Version (the code's version), Configured version (the version Nextcloud recorded as installed, "up to date" or "waiting for the upgrade"), Nextcloud, First-time setup and Support (localized), as TqTheming draws it
- AND without a declared environment the occ command that declares one MUST show on the version card
- AND the line that explains what thematiq does MUST be the General tab's lead line in the row under the tab strip, not a line on the version card
- AND the version card MUST appear before the token set selector
- AND there MUST NOT be a separate Thematiq heading row

#### Scenario: Hint text is localized
@e2e exclude covered by tests/vitest/adminTemplateL10n.spec.js::writes the hint line through $l->t() and ships it in Dutch (vitest)
- GIVEN the admin has their Nextcloud language set to Dutch
- WHEN the settings panel loads
- THEN the line MUST be displayed in Dutch via the `$l->t()` localization function

#### Scenario: Hint text provides sufficient context
@e2e exclude a reading judgement on the copy, not a page state; that the hint is present is its own scenario.
- GIVEN a first-time admin user opens the settings panel
- WHEN they read the line
- THEN they MUST understand that they can either choose a token set as a base OR adjust single tokens

### Requirement: Initial State for JavaScript Initialization
The settings panel MUST pass configuration data to JavaScript via Nextcloud's
initial-state channel, and MUST NOT pass it via HTML `data-*` attributes.

This requirement previously mandated the opposite. It was rewritten because it
contradicted ADR-004, which is the company-wide rule and wins: server data
reaches the frontend through `IInitialState::provideInitialState()` in PHP and
`loadState()` in JavaScript. Data attributes are not merely unidiomatic — they
break on CSP-hardened instances, and they break SILENTLY, because any markup
change that moves or renames the carrying element leaves the script parsing an
empty string and rendering as though the server had sent nothing at all.

#### Scenario: Token sets provided as initial state
@e2e exclude covered by tests/Unit/Settings/AdminInitialStateTest.php::testEveryKeyTheScriptReadsIsProvided (phpunit)
- GIVEN the settings panel renders
- WHEN `lib/Settings/Admin.php` builds the form
- THEN it MUST call `provideInitialState('tokenSets', ...)` with the full token set array
- AND the `#nldesign-settings` div MUST NOT carry a `data-token-sets` attribute
- AND encoding MUST be left to the initial-state channel rather than to `p(json_encode(...))` in the template

#### Scenario: Current token set provided as initial state
@e2e exclude covered by tests/Unit/Settings/AdminInitialStateTest.php::testEveryKeyTheScriptReadsIsProvided (phpunit)
- GIVEN the active token set is "amsterdam"
- WHEN `lib/Settings/Admin.php` builds the form
- THEN it MUST call `provideInitialState('currentTokenSet', 'amsterdam')`
- AND the `#nldesign-settings` div MUST NOT carry a `data-current-token-set` attribute

#### Scenario: Active preview and icon pack source provided as initial state
@e2e exclude covered by tests/Unit/Settings/AdminInitialStateTest.php::testEveryKeyTheScriptReadsIsProvided (phpunit)
- GIVEN a theme preview is running for the requesting admin, or an `icon_pack` override is set
- WHEN `lib/Settings/Admin.php` builds the form
- THEN it MUST call `provideInitialState('activePreview', ...)` and `provideInitialState('iconPackSource', ...)`
- AND neither value MUST appear as a `data-*` attribute on any rendered element

#### Scenario: JavaScript reads initial state on initialization
@e2e exclude no page state of its own: reading the initial state is an internal step whose effects are the dropdown, preview and icon-pack scenarios.
- GIVEN the admin.js script loads
- WHEN it initializes the settings panel
- THEN it MUST read token set data via `OCP.InitialState.loadState('nldesign', 'tokenSets', [])`
- AND it MUST read the current token set via `OCP.InitialState.loadState('nldesign', 'currentTokenSet', '')`
- AND it MUST NOT call `getAttribute('data-…')` for any server-provided value
- AND these values MUST drive the initial state of the dropdown and preview

### Requirement: Localization Support
All user-visible text in the settings panel MUST be localizable via Nextcloud's l10n system.

#### Scenario: All static text uses l10n
@e2e exclude covered by tests/vitest/adminTemplateL10n.spec.js::leaves no prose outside $l->t() and tests/vitest/adminTemplateL10n.spec.js::carries no prose in a title, label or placeholder attribute outside PHP (vitest)
- GIVEN the settings template renders
- WHEN user-visible text is output
- THEN every string MUST use `$l->t()` or `p($l->t())` for localization
- AND this includes: section title, button labels, checkbox labels, hint text, link text, and loading text

#### Scenario: Dutch translation available
@e2e tests/e2e/spec-coverage/admin-settings-languages.spec.ts
- GIVEN the admin has Nextcloud set to Dutch language
- WHEN the settings panel loads
- THEN all localizable strings MUST display in Dutch if translations are provided
- AND the app MUST include Dutch (nl) as a supported locale

#### Scenario: English fallback
@e2e tests/e2e/spec-coverage/admin-settings-languages.spec.ts
- GIVEN the admin has a language set for which no translation exists
- WHEN the settings panel loads
- THEN all strings MUST fall back to English (the source strings)

### Requirement: Theming Audit Log Panel

The settings panel MUST include a "Theming audit log" block showing the most recent 20 audit
entries in a table with columns Timestamp, User, Action, and Details, populated on panel load
from `GET /settings/audit?limit=20`, plus a **Download full log** control pointing at
`GET /settings/audit/export`. The table MUST render all entry values as text (escaped — entry
details can contain admin-supplied names), show an empty-state message when no entries exist,
and follow the panel's vanilla-JS, no-build-step architecture with localized English-source
strings.

#### Scenario: Recent entries are shown after a change

@e2e tests/e2e/spec-coverage/admin-audit-and-downloads.spec.ts
- GIVEN the admin has just changed the token set
- WHEN the settings panel reloads
- THEN the audit table's top row MUST show the `token_set_changed` entry with the admin's uid,
  the old and new set ids, and the timestamp

#### Scenario: Empty state

@e2e tests/e2e/spec-coverage/admin-audit-and-downloads.spec.ts
- GIVEN no audit entries exist yet
- WHEN the panel loads
- THEN the block MUST show a localized empty-state message instead of an empty table

#### Scenario: Entry content is escaped

@e2e tests/e2e/spec-coverage/admin-audit-and-downloads.spec.ts
- GIVEN an audit entry whose details contain markup-like characters (e.g. a custom set named
  `<img src=x>`)
- WHEN the table renders
- THEN the characters MUST appear as literal text and MUST NOT be parsed as HTML

#### Scenario: Full log download from the panel
@e2e exclude download button and response headers; proven by tests/vitest/admin-log-panel.spec.js ("downloads through the table's own button") and tests/Unit/Controller/AuditControllerTest.php::testExportHeaders (phpunit)

- GIVEN entries exist
- WHEN the admin activates "Download full log"
- THEN the browser MUST download `nldesign-audit.jsonl` containing every retained entry

### Requirement: Group Theming Mapping Section

The settings panel MUST include a "Group theming" section, implemented as vanilla PHP template
plus vanilla JavaScript (consistent with REQ-ASET-008 and the existing per-app theming list
pattern in `js/admin.js`), that lists the ordered group→token-set mapping rows and lets the
admin add, remove, and reorder them. Each row MUST contain: a group `<select>` (options from
the groups returned by `GET /settings/group-theming`, showing display names), a token-set
`<select>` (same option source as the main token-set dropdown), keyboard-operable move-up /
move-down buttons for priority reordering (no drag-and-drop requirement), and a remove button.
Every control MUST have an accessible name (associated `<label>` or `aria-label`). The section
MUST include an "Add mapping" button, a Save button that POSTs the full ordered mapping to
`/settings/group-theming`, a feedback element announcing success or the server's per-entry
validation error, and a localized hint stating (a) that row order is priority order — the first
matching group wins — and (b) the core-theming limitation: logo, mail templates and Nextcloud
core branding follow the instance default set, not the group set. Rendering an empty state
("No group mappings configured") is required when the mapping is empty. All strings use
`$l->t()` / the JS translation helpers with English source keys.

#### Scenario: Section lists mappings in priority order
@e2e exclude the panel is mounted in jsdom with the endpoints mocked; vitest tests/vitest/admin-group-theming.spec.js::renders mapping rows in the stored priority order

- GIVEN a stored mapping `[{gemeente-a → amsterdam}, {gemeente-b → utrecht}]`
- WHEN the admin opens the settings panel
- THEN the group theming section MUST render two rows in that order
- AND each row MUST show the group display name and the token set name in its selects

#### Scenario: Admin adds, reorders, and saves a mapping
@e2e exclude saving a group mapping re-themes every member of those groups on the shared instance; tests/vitest/admin-group-theming.spec.js (vitest, 'adds a mapping, saves it, moves it up, saves the order and reloads in that order') drives the panel through admin.js end to end, including the disabled move buttons of the unsaved row and a fresh panel load.

- GIVEN the admin adds a row mapping `gemeente-b` to `utrecht`
- AND the new row's move-up and move-down buttons are disabled while it is not saved yet (a row
  being added has no place in the order yet, as the TqGroups board draws it)
- AND the admin presses Save, then moves the saved row above an existing row using the move-up
  button
- WHEN they press Save again
- THEN the POST body MUST contain the rows in the displayed order
- AND on success the feedback element MUST announce the save
- AND after a panel reload the rows MUST render in the saved order

#### Scenario: Server validation error is surfaced per entry
@e2e exclude covered by tests/vitest/admin-group-theming.spec.js::surfaces a 422 validation error per entry without resetting the rows (vitest)

- GIVEN the server rejects the save with HTTP 422 naming an offending entry
- WHEN the response is handled
- THEN the feedback element MUST display the localized error including the offending
  group/set
- AND the rows MUST remain editable with no silent state reset

#### Scenario: Reordering works with the keyboard alone

@e2e tests/e2e/spec-coverage/admin-group-theming-panel.spec.ts
- GIVEN focus is on a row's move-up button
- WHEN the admin activates it with Enter or Space
- THEN the row MUST swap with its predecessor
- AND focus MUST remain on the moved row's move-up button (WCAG 2.1.1, no keyboard trap)

#### Scenario: Empty state and limitation hint are shown

@e2e tests/e2e/spec-coverage/admin-group-theming-panel.spec.ts
- GIVEN no group mappings are configured
- WHEN the section renders
- THEN it MUST show the localized empty state
- AND the hint stating priority ordering and the instance-global core-theming limitation MUST
  be visible whether or not mappings exist

### Requirement: Session Preview Controls

The settings panel MUST provide a "Preview in my session" button adjacent to the token set
dropdown that starts a per-user preview of the currently selected set (via
`POST /settings/preview`) instead of applying it instance-wide. While the requesting admin has
an active preview, the panel MUST display an active-preview row showing the previewed set's name
with Publish and Discard controls, and `js/admin.js` MUST detect the active preview on load so a
banner-initiated Publish opens the existing apply-dialog flow for the previewed set (whose
confirmation calls `POST /settings/preview/publish` rather than `POST /settings/tokenset`). All
new controls MUST follow the panel's existing vanilla-JS architecture (no Vue, no build step),
be localized via `$l->t()` / `t('nldesign', …)` with English source keys, and carry labels
programmatically associated with their controls.

#### Scenario: Preview button starts a session-only preview

- GIVEN the admin selects "Gemeente Amsterdam" in the token set dropdown
- WHEN they activate "Preview in my session"
- THEN the client MUST call `POST /settings/preview` with the selected id
- AND the instance-wide `token_set` app value MUST NOT change
- AND after reload the panel MUST show the active-preview row for "Gemeente Amsterdam"

#### Scenario: Active-preview row offers Publish and Discard

- GIVEN the requesting admin has an active preview
- WHEN the settings panel loads
- THEN a row MUST show the previewed set's name and Publish and Discard controls
- AND Discard MUST call `DELETE /settings/preview` and refresh the panel state
- AND Publish MUST run the existing apply dialog (and theming-sync dialog when applicable)
  before calling `POST /settings/preview/publish`

#### Scenario: Panel without an active preview is unchanged

- GIVEN the requesting admin has no active preview
- WHEN the settings panel loads
- THEN no active-preview row MUST render and every pre-existing control MUST behave exactly as
  specified by the other requirements of this spec

### Requirement: Configuration Bundle Controls

The settings panel MUST provide a "Configuration" block with a **Download configuration** button
(navigating to `GET /settings/config/export`) and an **Upload configuration** control
(multipart `POST /settings/config/import`). An upload MUST NOT apply at once: the panel MUST first
run the dry run and show what the file would change per section in a dialog with Cancel and Apply,
or say that nothing would change and offer only Close (config-portability, "The Panel Previews An
Upload Before It Applies"). After Apply, or when the file is refused, the panel MUST display the
import result — success, or the complete all-or-nothing error listing on validation failure — as
a message under the card, and on a successfully applied import MUST refresh the panel so the token
set dropdown, toggles, exclusion list, and token editor reflect the imported state. The controls MUST follow the panel's vanilla-JS architecture (no
Vue, no build step), be localized with English source keys, and have labels programmatically
associated with the controls. The block SHOULD state that this bundle is the OTAP-promotion
path and covers the complete configuration, unlike the overrides-only download.

#### Scenario: Download configuration button

@e2e tests/e2e/spec-coverage/admin-audit-and-downloads.spec.ts
- GIVEN the settings panel is loaded
- WHEN the admin activates "Download configuration"
- THEN the browser MUST download `nldesign-config.json` containing the full bundle

#### Scenario: Successful upload refreshes panel state
@e2e exclude applying a bundle rewrites the whole configuration of the shared e2e instance; tests/vitest/admin-bundle-preview.spec.js (vitest, 'shows what the file would change' and 'posts the previewed contents once on Apply and reloads') asserts the old -> new token set line before anything is applied, one apply request and the reload; tests/Unit/Service/ConfigBundleServiceTest.php proves the import writes the values the reloaded panel renders.

- GIVEN a valid bundle whose token set differs from the live one
- WHEN the admin uploads it
- THEN the dialog MUST name the old and the new token set before anything is applied
- AND after Apply the page MUST reload, so the dropdown, toggles, exclusion list, and token
  editor are rendered from the imported values

#### Scenario: Failed upload shows the full error listing and changes nothing
@e2e exclude the bundle validator's 400 is produced by the server only for a crafted file; tests/vitest/admin-bundle-preview.spec.js (vitest, 'lists every section error of a refused bundle') asserts the listing, no dialog, no apply request and no reload, so every control keeps its pre-upload value; the server side is tests/Unit/Service/ConfigBundleServiceTest.php.

- GIVEN a bundle with a hard validation error in one section
- WHEN the admin uploads it
- THEN the panel MUST show the complete per-section error listing (HTTP 400 body) and open no dialog
- AND every control MUST still show the pre-upload configuration

### Requirement: The Panel Publishes What The Instrument Reads
The settings section MUST publish the component inventory, the conversion reason vocabulary,
the active set's resolved `--nldesign-*` values and the variable-to-token map over the
initial-state channel, for the set the page is WEARING — a session preview wins over the
instance-wide set, exactly as the render does.

#### Scenario: The instrument describes the set on the page
@e2e exclude covered by tests/Unit/Settings/AdminInitialStateTest.php::testThePlaygroundDescribesThePreviewedSet (phpunit)
- GIVEN an active session preview of a set other than the instance-wide one
- WHEN the admin opens the settings section
- THEN the published token values MUST be the previewed set's

#### Scenario: A missing key is not a crash
@e2e exclude covered by tests/vitest/playgroundComponentEdit.spec.js::an edit under a component leaves the token editor unchanged when the component inventory cannot be read (vitest)
- GIVEN the component inventory cannot be read
- WHEN the settings section renders
- THEN it MUST render its token editor unchanged
- AND the instrument MUST simply not build

### Requirement: The Token Editor Remains The Full View
The tabbed token editor MUST remain, and MUST keep writing through the overrides endpoint.
The instrument MUST NOT replace it: "full view" MUST be the first chip of every tab and MUST
restore the complete list, so an admin who knows the variable's name is never forced through
a component to set it.

#### Scenario: The token editor still saves
@e2e tests/e2e/spec-coverage/admin-settings-panel.spec.ts
- GIVEN an edit made in the settings section's token editor
- WHEN the admin saves
- THEN it MUST be written through the overrides endpoint exactly as before this change

#### Scenario: The full list is one click away
@e2e exclude covered by tests/vitest/playgroundInstrument.spec.js::lists only the chosen component tokens, names what each paints, and returns to the full list (vitest, seen failing with the tab's panel left hidden)
- GIVEN a component selected in the instrument
- WHEN the admin returns to the full view
- THEN every token of the open tab MUST be listed again, unchanged

### Requirement: The admin page is drawn as TqTheming (REQ-ASET-101)
The Theming administration page MUST show the fleet admin head (title, Documentation, the breadcrumb
Administration settings / Theming / tab, the scope line) and under it an underline tab strip, as the
`TqAdminHeader` board draws it, with eight tabs in this order and with these fragments: General
(`#general`), Name, colour and logo (`#nextcloud`), Own sets and gallery (`#sets`), Layout
(`#layout`), Lettering and dark variant (`#typography`), Components and tokens (`#tokens`), Groups
and apps (`#groups`) and Changes (`#log`). General MUST hold the version card first (with the
environment chip), then the Active token set card and the Token sets table, and MUST NOT hold the
token editor or its preview; Name, colour and logo
MUST hold Nextcloud's own theming form and the switch Keep the Nextcloud theme in line with the set;
Own sets and gallery MUST hold the own token sets (the panel titled Own sets and gallery), Theme gallery and updates, Scheduled switches and
Configuration bundle; Layout MUST hold the Layout cards, Environment marker and AI assistant;
Lettering and dark variant MUST hold Website: lettering, Fonts, Dark variant and Contrast report;
Components and tokens MUST hold Components and tokens and Custom CSS; Groups and apps MUST hold
the house style per group (the panel titled Groups and apps), Brand per app and Email and documents; Changes MUST hold the log and Restore.
There MUST NOT be a tab that only lists links, and no row of panel links under the strip: each panel MUST open from an entry the boards draw on its tab, a side card with a link (Theme gallery and updates and Scheduled switches on Own sets and gallery; Environment marker and AI assistant on Layout; Brand per app and Email and documents on Groups and apps; Own tokens and Custom CSS on Components and tokens, beside the preview) or a card with buttons (Fonts and Contrast report on Lettering and dark variant). The open tab MUST be the URL fragment: a fragment
naming a tab MUST open it, without one General MUST open, and a panel's hash MUST open the tab that
holds the panel and the panel inside it. Only the open tab MUST be shown. The strip MUST be a
`tablist` whose tabs move with the arrow keys, Home and End. The strip MUST wrap onto another row instead of scrolling when the tabs do not fit, and opening, hovering or focusing a tab MUST NOT change any tab's width or position. The page MUST NOT show a buildiq square
and the head MUST NOT carry page-local actions: a tab's actions sit in the row under the head, Save
at the right of the card it saves. The head MUST look the same on every tab, so the tab strip stays
in place: the title of the open panel, or the open tab's label when no panel is open, then the
breadcrumb (Administration settings / Themes and appearance / Thematiq / ...), naming a set by its
name, followed by the page's scope ("applies to the whole organisation") after a middle
dot. The panel a tab opens on is titled after the tab. A panel's lead line, its status pills first, MUST sit at the left of the row under the
tab strip with the panel's actions at the right, as every panel board draws it. The cards keep the structure, labels, spacing, sizes, colours and
radii of their boards (`TqTheming`, `TqAdminNameColourLogo`, `TqOwnSets`, `TqLayout`,
`TqAdminFonts`, `TqComponents`, `TqGroups`, `TqLog` and the detail boards of each tab). Only
demo data (names, counts, dates) MAY differ.

#### Scenario: Each tab opens by its fragment
@e2e exclude fragment routing of the tab strip; proven by tests/vitest/admin-tabs.spec.js ('opens #%s from the fragment', one case per tab), seen failing with the fragment ignored
- GIVEN an administrator
- WHEN they open `/settings/admin/theming#layout`
- THEN the Layout tab MUST be selected and the Layout card shown
- AND the version card and Nextcloud's own form MUST be hidden
- AND the same MUST hold for `#general`, `#nextcloud`, `#sets`, `#typography`, `#tokens`, `#groups` and `#log` with their own content

#### Scenario: General opens on arrival
@e2e exclude start tab of the tab strip; proven by tests/vitest/admin-tabs.spec.js ('draws the eight tabs of TqAdminHeader and opens General, with the version card, on arrival'), seen failing with another tab as the start
- GIVEN an administrator
- WHEN they open `/settings/admin/theming` without a fragment
- THEN General MUST be selected and the version card shown first

#### Scenario: Every tab draws the same head
@e2e tests/e2e/spec-coverage/admin-settings-head-and-links.spec.ts
- GIVEN an administrator on `/settings/admin/theming`
- WHEN they switch from General to Lettering and dark variant, Changes and Name, colour and logo
- THEN the head MUST show each tab's label as its title, the breadcrumb and the scope line
- AND the tab strip MUST stay at the same height

#### Scenario: No link empties the page
@e2e tests/e2e/spec-coverage/admin-settings-links.spec.ts
- GIVEN an administrator on a panel of `/settings/admin/theming`
- WHEN they follow "Themes and appearance" or "Token sets" in the breadcrumb, or a link to a bare `#`
- THEN General MUST be selected and shown
- AND "To the active token set" in Scheduled switches MUST open the active set's page (`#set/<id>`)
- AND "Change default token set" in Groups and apps MUST open General, where the set is chosen

#### Scenario: The token editor has one home
- GIVEN an administrator on General
- WHEN they look for "Custom token overrides"
- THEN General MUST NOT show it
- AND `#tokens`, `#components` and the preview's own fragment `#preview=<tab>/<component>` MUST open Components and tokens with the selector, the preview and the token editor

#### Scenario: A panel's lead line sits in the row under the strip
@e2e exclude the panel is mounted in jsdom with the endpoints mocked; vitest tests/vitest/admin-panels.spec.js::writes the panel's lead line, its pills first, in the row under the strip, not under the breadcrumb and tests/vitest/admin-panels.spec.js::puts the panel's actions in the row under the strip and keeps the head's Documentation
- GIVEN an administrator
- WHEN they open `/settings/admin/theming#switches`
- THEN the panel's line, how many switches are planned, MUST sit at the left of the row under the tab strip, beside Plan a switch
- AND the head MUST show the breadcrumb, a middle dot and "applies to the whole organisation"
- AND no status pill or panel line MUST sit in the head

#### Scenario: A panel opens from the entry its tab draws
- GIVEN an administrator on `/settings/admin/theming#groups`
- WHEN they follow "Set up brand per app" in the side card Brand per app
- THEN the Brand per app panel MUST open
- AND no row of panel links MUST be shown under the tab strip

#### Scenario: A panel's hash lands on its tab
- GIVEN an administrator
- WHEN they open `/settings/admin/theming#fonts`
- THEN the Lettering and dark variant tab MUST be selected and the Fonts panel open

#### Scenario: The page against its board
@e2e exclude a board pairing is a visual measure, not a DOM assertion: measured by compdiff with the TqTheming row and the one row per tab of tests/compdiff/admin-boards.tsv against its design-system board
- GIVEN an administrator on `/settings/admin/theming`
- WHEN compdiff measures each tab against its board
- THEN every board component MUST pair with a live component
- AND no paired component MUST carry a flag

#### Scenario: The tab strip wraps and holds still
@e2e exclude the rules are read from the stylesheet, not a rendered window; vitest tests/vitest/admin-tabs-hold-still.spec.js::wraps instead of scrolling, rows flush under one rule and tests/vitest/admin-tabs-hold-still.spec.js::changes nothing that sizes or places a tab when it is open, hovered or focused
- GIVEN an administrator on `/settings/admin/theming` in a window too narrow for the eight tabs on one row
- WHEN the strip wraps onto a second row
- THEN it MUST keep one rule under the whole strip and MUST NOT scroll
- AND opening, hovering or focusing a tab MUST NOT change any tab's width or position, nor where the strip wraps

### Requirement: Each confirmation is the dialog its board draws (REQ-ASET-102)
Applying a set, updating the Nextcloud theme, going back to Nextcloud, saving as a new theme, saving
or uploading overrides, editing base tokens, choosing brands on import, the result of a set upload,
adding or deprecating a token and restoring a version MUST each open a modal dialog drawn as its
board (TqApplyTokenSet, TqUpdateTheming, TqBackToNextcloud, TqNewTheme,
TqSaveOverrides, TqUploadOverrides, TqBaseTokens, TqChooseBrands, TqUploadSet,
TqAddToken, TqDeprecateToken, TqRestoreVersion). Each dialog MUST be a file of its own,
close on Escape and give focus back to the control that opened it.

#### Scenario: Applying another set
@e2e exclude a board pairing is a visual measure, not a DOM assertion: measured by compdiff with the TqApplyTokenSet row of tests/compdiff/admin-boards.tsv against its design-system board
- GIVEN an administrator on the Theming page
- WHEN they choose another set and apply it
- THEN the dialog of TqApplyTokenSet MUST open
- AND compdiff MUST pair every component of that board with no flag

### Requirement: Each tool is the page or panel its board draws (REQ-ASET-103)
The tools that the page now lists one under the other MUST each be reachable from the Theming page
and drawn as their board: TqTokenSet, TqComponents, TqOwnComponent, TqMotion, TqLayout,
TqDark, TqOwnSets, TqOwnTokens, TqBrandPerApp, TqGroups, TqFonts, TqEmailDocuments,
TqOwnCss, TqSwitches, TqGallery, TqBundle, TqContrastReport, TqLog, TqAiAssistant,
TqEnvironmentMarker and TqPreviewSession. A board element whose feature thematiq does not have
MUST be left out and named in the task of its board.

#### Scenario: The token set page
@e2e exclude a board pairing is a visual measure, not a DOM assertion: measured by compdiff with the TqTokenSet row of tests/compdiff/admin-boards.tsv against its design-system board
- GIVEN an administrator on the Theming page
- WHEN they open the Zuiddrecht set
- THEN the page MUST be drawn as TqTokenSet
- AND compdiff MUST pair every component with no flag

#### Scenario: An accent that carries ink is measured with the ink on it
@e2e exclude covered by tests/vitest/admin-token-set-panel.spec.js::measures an accent that carries ink with the text colour on it (board zuidwaard/TqSet) and ::keeps measuring the accent as text on white when the set uses it as text (vitest)
- GIVEN a set whose `--nldesign-color-accent-text` differs from its `--nldesign-color-accent` (zuidwaard: sun #F28C28, orange text #9A4D00, text #1B1C1D)
- WHEN an administrator opens that set's page, tab Colours
- THEN the accent row MUST measure the accent against the set's `--nldesign-color-text` and read "Ink on it, 7.0 : 1" in a passing pill, as board zuidwaard/TqSet draws it
- AND the accent-text row MUST keep the text measure on white
- AND a set whose accent text equals its accent, or that declares none, MUST still measure the accent as text on white

### Requirement: Table column headers sort and filter (REQ-ASET-104)
Every data column header of the panel tables whose board draws header controls (TqLog,
TqContrastReport, TqSwitches, TqOwnSets, TqBrandPerApp and both tables of TqOwnTokens) MUST carry
the label and a chevron as one sort button, followed by a 22px filter
button with `aria-haspopup="dialog"` and the accessible name "Filter by <column>". An empty or
visually hidden header (the Actions column) and a header that spans columns MUST get neither.
Sorting MUST order the table's rows by that column's text, ascending first and descending on the
next press, with `aria-sort` on the header. The filter button MUST open a dialog with a checkbox
list of the column's values when there are at most twelve, else a "Contains" text box, with Clear
and Apply; Escape MUST close it and return focus to the filter button. A set filter MUST show on
its button (primary colour and a dot) and end its accessible name in "(active)". Sort and filter
MUST hold when the panel reloads its rows, and a row with one cell spanning the table (an empty
state) MUST never be sorted or hidden. TqGroups draws no header controls and gets none. A fixed
reference table, whose rows are the same on every server, MUST get none either: the Environment
marker's "What the marker looks like" table (TqEnvironmentMarker) carries plain headers.

#### Scenario: Sorting the switches by token set
@e2e tests/e2e/spec-coverage/admin-group-theming-panel.spec.ts
- GIVEN an administrator on the Scheduled switches panel with two switches listed
- WHEN they press the "Token set" header
- THEN the rows MUST be ordered by token set, A to Z
- AND the header MUST carry `aria-sort="ascending"`

#### Scenario: Filtering the log by action
@e2e tests/e2e/spec-coverage/admin-settings-head-and-links.spec.ts
- GIVEN an administrator on the Log panel
- WHEN they press "Filter by Action", tick one action and press Apply
- THEN only the rows with that action MUST stay visible
- AND the filter button's name MUST be "Filter by Action (active)"

#### Scenario: The environment marker's reference table has plain headers
@e2e tests/e2e/spec-coverage/admin-group-theming-panel.spec.ts
- GIVEN an administrator on the Environment marker panel
- WHEN they look at the "What the marker looks like" table
- THEN its headers MUST carry no sort button and no filter button
- AND the Scheduled switches table MUST still carry both

### Requirement: Layout and options wait for Save (REQ-ASET-105)
A choice made in the Layout and options panel (TqLayout) MUST NOT be saved when it is made: every
option and switch of the panel, the borrowed overview options and the Menu card's switches alike,
MUST stay in the panel's Before and After preview and in the changes in this session until the
administrator presses Save in the panel's header. The session card MUST count the waiting choices and
say "{count} choices, only in the preview until you save." ("1 choice, ..." for one, "No choices
waiting to be saved." for none), with the hint "Save puts them live for everyone and writes a line in
the log." A choice set back to its saved value MUST leave the list. Save MUST be
the header's primary action, disabled while nothing waits; pressing it MUST save every waiting choice
through that choice's own endpoint (the layout options in one request) and empty the list. Leaving the
panel without Save MUST set every waiting choice back to its saved value, saving nothing. The same
options on the overview card MUST keep saving at once.

Boards: TqLayout.

#### Scenario: A choice waits in the preview
@e2e tests/e2e/spec-coverage/admin-settings-panel.spec.ts
- GIVEN an administrator on Layout and options
- WHEN they switch "Create row in the apps menu" off
- THEN no save request MUST be sent
- AND the session card MUST say "1 choice, only in the preview until you save."
- AND Save in the header MUST be enabled

#### Scenario: Save puts the waiting choices live
@e2e tests/e2e/spec-coverage/quick-actions-toggles.spec.ts
- GIVEN an administrator on Layout and options with one waiting choice
- WHEN they press Save in the header
- THEN the choice MUST be saved for everyone
- AND the session card MUST say "No choices waiting to be saved."

#### Scenario: Leaving unsaved sets the choices back
@e2e exclude the panel is mounted in jsdom with the endpoints mocked; vitest tests/vitest/admin-panels.spec.js::sets an unsaved choice back when the panel closes
- GIVEN an administrator on Layout and options with one waiting choice
- WHEN they leave the panel without Save
- THEN nothing MUST be saved
- AND the control MUST show its saved value again

## Current Implementation Status

**Fully implemented:**
- Settings panel registration in the `theming` section with priority 50 (`lib/Settings/Admin.php`: `getSection()` returns `'theming'`, `getPriority()` returns `50`)
- `Admin::getForm()` returns a `TemplateResponse` for `settings/admin` with all four required parameters: `tokenSets`, `currentTokenSet`, `hideSlogan`, `showMenuLabels` (`lib/Settings/Admin.php` lines 73-106)
- Token set dropdown populated from `TokenSetService::getAvailableTokenSets()` with `<option>` elements using `id` as value, `name` as display text, and `data-design-system` attribute (`templates/settings/admin.php` lines 27-36)
- Token set selection saves via JS `POST /apps/nldesign/settings/tokenset` (`js/admin.js`)
- Live preview box with `.nldesign-preview-box`, preview header bar, primary and secondary buttons (`templates/settings/admin.php` lines 63-72)
- Hide slogan checkbox with id `nldesign-hide-slogan`, checked state from `$_['hideSlogan']`, label text "Hide the Nextcloud slogan on the login page" (`templates/settings/admin.php` lines 39-49)
- Show menu labels checkbox with id `nldesign-show-menu-labels`, checked state from `$_['showMenuLabels']`, label text "Show text labels in app menu (hide icons)" (`templates/settings/admin.php` lines 51-61)
- Documentation link per design system (`documentation_url` in `design-systems.json`, `Admin::getForm()`), rendered from `documentationUrl` and kept in step with the dropdown by `js/admin.js` `updateDocumentationLink()`, with `target="_blank"` and `rel="noopener noreferrer"`
- External link to `https://nldesignsystem.nl/` with arrow indicator (`templates/settings/admin.php` lines 80-82)
- Vanilla PHP template loads `script('nldesign', 'admin')` and `style('nldesign', 'admin')` with no Vue/webpack (`templates/settings/admin.php` lines 7-8)
- XSS prevention via `p()` for every value rendered into the template; structured server data is not hand-encoded into markup at all (`templates/settings/admin.php`)
- `@AuthorizedAdminSetting(settings=OCA\Thematiq\Settings\Admin)` annotation on all controller methods (`lib/Controller/SettingsController.php`)
- Token editor mount point at `#nldesign-token-editor` (`templates/settings/admin.php` lines 74-77)
- Initial state (`tokenSets`, `currentTokenSet`, `activePreview`, `iconPackSource`) provided for JS initialization (`lib/Settings/Admin.php`); no `data-*` attributes on the `#nldesign-settings` div
- All user-visible text uses `$l->t()` for localization
- Design system badge element `#nldesign-design-system-badge` (`templates/settings/admin.php` line 36)

**Not yet implemented:**
- All requirements in this spec are fully implemented.

## Standards & References
- NL Design System community: https://nldesignsystem.nl/
- Nextcloud `ISettings` interface for admin settings registration
- Nextcloud `TemplateResponse` for server-side rendered PHP templates
- WCAG 2.1 AA: form labels are associated with inputs via `for`/`id` attributes (SC 1.3.1, SC 3.3.2)
- OWASP XSS prevention via PHP `p()` helper for HTML escaping
- Nextcloud l10n: `IL10N::t()` for translatable strings

### Requirement: The component instruments follow their boards (REQ-ASET-106)
The Components and tokens panel (TqComponents, TqOwnComponent) is the token editor's only home. It
MUST stack three cards: the second, the preview, in an 800px column beside the side cards, the
first and the third, the token list, across the width of that column and the side cards, so the
token names and values fit; in a card narrower than 720px
a row MUST put its controls under its name. The first card MUST carry the title "Custom token overrides", the component groups
as a tablist and the components of the open group as chips as wide as their own bold text. The
second card MUST carry the preview, titled "Preview" with the open group and component after it,
and draw the workspace as a flat frame with no shadow. The third card MUST carry the number of
editable tokens as its title, the search field, a note above the rows that says Nextcloud's base
tokens are locked and why, with the switch "Also edit Nextcloud's base tokens" in it, the token
rows, a row of Download, Upload, Export as token set and Save overrides under a rule, and the two
switches about asking before saving. Every reset button MUST end at the row's right edge. The
component variable groups MUST be disclosure rows with a chevron icon. A token row MUST put its
name on the left and its value line on the right, with the value line's reset button at its end.
A colour row with a dark line MUST give that line its own reset button. That button MUST empty
the dark field, so the dark value is derived from the light value again. The Motion tokens panel
(TqMotion) MUST put Full view and Motion in a main column next to a 300px Where motion lives
card, and the Motion card MUST show the switch "Also edit Nextcloud's base tokens" under its notice,
which MUST say that the rows are open once the switch is on. Full view MUST draw its title and lead on one line and the dialog and notification on a
grey stage, as the board places them.
The line under the breadcrumb MUST show the number of editable tokens beside Active, and follow
it when the editor counts again. The breadcrumb MUST name the active set by its display name. On Components and tokens the Own tokens and Custom CSS cards MUST
start level with the Preview card; on Your components they MUST NOT show and the column MUST be
800px wide. On both panels every reset button MUST be an outlined
button with the undo icon, and a field the base token lock holds MUST show a light grey ground
with grey text. A saved own component MUST sit in a dashed frame, with its drawing in a frame as
tall as the drawing, the note on a rule under it, and Save and Remove in one row; the rows under
it MUST open with "Your code reads N tokens", followed by where a value from the token set is
changed, and show each token's value and reset button without the source column or opacity.

#### Scenario: The dark line resets on its own
@e2e exclude covered by tests/vitest/admin-token-value-types.spec.js::resets the dark line on its own, back to the derived value (vitest)
- GIVEN an administrator on Components and tokens with an own dark value for a colour token
- WHEN they press the reset button on that token's dark line
- THEN the dark field MUST be empty and show the derived value
- AND the token's light value MUST stay as it was

#### Scenario: The locked base tokens say why, above the rows
@e2e tests/e2e/spec-coverage/admin-settings-base-token-note.spec.ts
- GIVEN an administrator on Components and tokens
- WHEN the token list renders
- THEN a note above the first row MUST say that Nextcloud's base tokens are locked and why
- AND it MUST hold "Also edit Nextcloud's base tokens", which after the warning opens the rows and says so

#### Scenario: Motion tokens offers the unlock its notice asks for
- GIVEN an administrator on Motion tokens
- WHEN they tick "Also edit Nextcloud's base tokens" in the Motion card and accept the warning
- THEN the notice MUST say the rows are open
- AND Animation fast, Animation slow and Animation easing MUST be editable

#### Scenario: The component groups are a tablist
@e2e tests/e2e/spec-coverage/admin-settings-head-and-links.spec.ts
- GIVEN an administrator on Components and tokens with the focus on the Content group
- WHEN they press the right arrow key
- THEN the next group MUST open and take the focus

#### Scenario: The panels pair with their boards
@e2e exclude a board pairing is a visual measure, not a DOM assertion: measured by compdiff with the TqComponents and TqOwnComponent rows of tests/compdiff/admin-boards.tsv against its design-system board
- GIVEN the seeded instance of tests/compdiff/seed.sh
- WHEN compdiff measures the three rows of tests/compdiff/admin-boards.tsv
- THEN every component of each board MUST pair with the panel, except the drawing of an own
  component, which the panel draws inside its own frame (an iframe) that compdiff does not read

### Requirement: The Name, colour and logo tab is drawn as TqAdminNameColourLogo (REQ-ASET-107)
The Name, colour and logo tab (`#nextcloud`) MUST open with thematiq's cards of
TqAdminNameColourLogo above Nextcloud's own theming form. **Name and links** MUST show Nextcloud's
name, web link, slogan, privacy policy link and legal notice link under the labels Nextcloud's own
form gives them, each with the hint its board draws, one term ("login page") for the login page, and
Nextcloud's own name, web link and slogan as the placeholder while none is stored, and its Save MUST write the changed values through Nextcloud's own theming endpoint, so Nextcloud's
validation and messages apply. **Colours and images** MUST carry the same "Keep the Nextcloud theme
in line with the set" switch as General (one setting, both switches show it), the facts its board
lists (primary colour, background colour, logo, background and login image, favicon) as Nextcloud
holds them now, "Update the Nextcloud theme now", which applies the active set to Nextcloud's theme
at once (`POST /apps/thematiq/settings/core-theming-apply`) and leaves the switch as it is, and "Back to standard Nextcloud", which turns the switch off and puts Nextcloud's own
colours and images back; name and links stay. While the switch is on, the fields of Nextcloud's own
form that the set fills (primary and background colour, background image, logos and favicon) MUST be
locked under a note that points to the switch; turning the switch off MUST unlock them without a
reload. The card's intro MUST NOT name a count its facts do not match.

#### Scenario: The tab opens on the cards
@e2e exclude a board pairing is a visual measure, not a DOM assertion: measured by compdiff with the TqAdminNameColourLogo row of tests/compdiff/admin-boards.tsv against its design-system board
- GIVEN the seeded instance of tests/compdiff/seed.sh
- WHEN compdiff measures the TqAdminNameColourLogo row of tests/compdiff/admin-boards.tsv
- THEN Name and links and Colours and images MUST pair with their board with no flag

#### Scenario: Nextcloud's fields are locked while the theme follows the set
- GIVEN "Keep the Nextcloud theme in line with the set" is on
- WHEN the administrator opens `/settings/admin/theming#nextcloud`
- THEN the colour, image, logo and favicon fields of Nextcloud's form MUST be locked, with a note that
  points to the switch, and "Disable user theming" MUST stay editable
- AND turning the switch off MUST unlock them without a reload

#### Scenario: Updating the Nextcloud theme once
@e2e exclude covered by tests/Unit/Service/ActiveTokenSetServiceTest.php::testApplyingOnceLeavesFollowingAsItIs (phpunit) and tests/Unit/Controller/SettingsControllerTest.php::testApplyCoreThemingAppliesOnceWithoutFollowing (phpunit) and tests/vitest/admin-core-theming-update-now.spec.js::posts to the apply-once endpoint, never to the follow switch (vitest) and tests/vitest/admin-core-theming-update-now.spec.js::is off, with its reason, while the active set is Nextcloud and follows a change of set (vitest)
- GIVEN "Keep the Nextcloud theme in line with the set" is off
- WHEN the administrator presses "Update the Nextcloud theme now"
- THEN the active set MUST be applied to Nextcloud's theme
- AND the switch MUST still be off after the page reloads, with no `toggle_changed` line in the log
- AND while Nextcloud's own set is active the button MUST be disabled with the reason beside it, as
  there is nothing to apply

#### Scenario: Saving a link
@e2e exclude covered by tests/vitest/admin-core-theming-cards.spec.js::"saves the Legal notice link as Nextcloud's imprintUrl (Saving a link)" and "shows Nextcloud's own message as an error on the field it refuses (#2518)" and tests/vitest/admin-core-theming-cards-css.spec.js::'draws a refused value as an error after an alert icon, the field marked in the error colour' (vitest)
- GIVEN an administrator on `/settings/admin/theming#nextcloud`
- WHEN they fill in Legal notice link and press Save
- THEN Nextcloud's `imprintUrl` MUST hold the address
- AND a value Nextcloud refuses, such as a web link that is not a URL, MUST show Nextcloud's own message
  under that field, drawn as an error with an icon, and the field MUST be marked invalid (`aria-invalid`)
  with the message tied to it

### Requirement: Lettering and dark variant is drawn as TqAdminFonts (REQ-ASET-108)
The Lettering and dark variant tab (`#typography`) MUST show the four cards of TqAdminFonts.
**Website: lettering** MUST list each size the active set gives the portaliq website in a table of
role, size, weight and a preview in that weight, with "In the token set" at the card's foot.
**Typefaces** MUST state the face of the headings and of the body text (uploaded, from the library
or from the token set), the uploaded fonts and the library, list each uploaded font with its file
facts, its role and Delete (which asks as the Fonts panel does), and lead to the Fonts panel with
Upload font and Manage fonts. **Dark variant** MUST carry the dark-variants switch with its hint,
the generator version, how many of the listed colours the dark file adjusts and its contrast
warnings, Save and "View and adjust the dark variant". **Contrast report** MUST show the colour
pairs measured, how many meet AA and AAA, when it was measured, the Markdown and JSON downloads and
Open report.

#### Scenario: The tab opens on the four cards
@e2e exclude a board pairing is a visual measure, not a DOM assertion: measured by compdiff with the TqAdminFonts row of tests/compdiff/admin-boards.tsv against its design-system board
- GIVEN the seeded instance of tests/compdiff/seed.sh
- WHEN compdiff measures the TqAdminFonts row of tests/compdiff/admin-boards.tsv
- THEN every card MUST pair with its board with no flag
- AND the board's uploaded fonts list MUST pair only after `seed.sh font`, which the seed leaves out
  because an uploaded font becomes the face of every page

#### Scenario: AAA is counted against the stricter threshold
@e2e exclude covered by tests/vitest/admin-typography-cards.spec.js::counts AA by verdict and AAA against the stricter threshold (vitest)
- GIVEN a contrast report whose pair needs 4.5:1 and reaches 5.6:1
- WHEN the Contrast report card draws its figures
- THEN the pair MUST count for AA and not for AAA, which asks 7:1

### Requirement: The dark version of the logo is a choice (REQ-ASET-109)
The Name, colour and logo tab MUST show the card **Dark version of the logo** of TqAdminNameColourLogo under
Colours and images, with one choice, "Logo on a dark background": the logo from the token set (naming its file),
the same logo as in the light version, or an own file, SVG or PNG of at most 2 MB, and Save. The dark mode MUST
show the chosen logo: the set's dark logo, the light logo, or the own file. Without a saved choice the dark mode
MUST behave as before (the set's dark logo when it ships one). An admin's brand logo MUST still win in both modes.
The own file MUST be readable without signing in, because the login page shows it, and MUST be served as an image
that runs no script. An SVG with script or other active content, a file of another type and a file over 2 MB MUST
be refused with the reason.

#### Scenario: The card pairs with its board
@e2e exclude a board pairing is a visual measure, not a DOM assertion: measured by compdiff with the TqAdminNameColourLogo row of tests/compdiff/admin-boards.tsv against its design-system board
- GIVEN the seeded instance of tests/compdiff/seed.sh
- WHEN compdiff measures the TqAdminNameColourLogo row of tests/compdiff/admin-boards.tsv
- THEN the card Dark version of the logo MUST pair with its board

#### Scenario: Same logo in dark mode
@e2e exclude covered by tests/Unit/Service/LogoLayerServiceTest.php::testTheDarkLogoFollowsTheChoice (phpunit) and tests/Unit/Controller/DarkLogoControllerTest.php::testSaveStoresTheModeAndReturnsTheState (phpunit)
- GIVEN a set that ships a dark logo
- WHEN an administrator chooses "The same logo as in the light version" and presses Save
- THEN the dark mode MUST show the light logo

#### Scenario: Own file
@e2e exclude covered by tests/Unit/Service/LogoLayerServiceTest.php::testTheDarkLogoFollowsTheChoice (phpunit) and tests/Unit/Controller/DarkLogoControllerTest.php::testUploadStoresTheFile (phpunit) and tests/Unit/Controller/DarkLogoControllerTest.php::testUploadMapsTheRefusals (phpunit) and tests/Unit/Controller/DarkLogoControllerTest.php::testTheAssetRouteIsPublicAndRateLimited (phpunit)
- GIVEN an administrator on the tab
- WHEN they choose "Your own file", pick a PNG of 40 KB and press Save
- THEN the dark mode MUST show that file, also on the login page
- AND an SVG with a script element MUST be refused with "Upload an SVG or PNG; an SVG may not contain script."

### Requirement: Code blocks follow the theme and the token set (REQ-ASET-110)
Every code block on the Theming page (an occ command, a config.php line, a CSS or API example) MUST
look the same on every panel and MUST NOT be drawn in the inverse of the page colours. When the
active token set declares them, each property MUST come from these tokens, the first one declared:
background `--utrecht-code-block-background-color`, `--nl-code-block-background-color`; text colour
`--utrecht-code-block-color`, `--nl-code-block-color`; font family, font size and line height
`--utrecht-code-block-font-family` / `-font-size` / `-line-height`, then the same `--nl-code-block-*`
names; padding `--utrecht-code-block-padding-{block,inline}-{start,end}`, then
`--nl-code-block-padding-{block,inline}`; font weight only `--utrecht-code-block-font-weight`; corner
radius only `--nl-code-block-border-radius`; border width and colour only
`--nldesign-component-code-block-border-width` and `--nldesign-component-code-block-border-color`,
which neither standard has. Without them it MUST follow Nextcloud's theme: `--color-background-dark`
(a step darker than the page in light, a step lighter in dark), `--color-main-text`, a 1px border in
`--color-border-dark` (then `--color-border`) and `--border-radius-small`. A long command MUST wrap
softly where the browser may break a line, scroll a run it cannot break, and show a focus outline
when it takes keyboard focus.

#### Scenario: No code-block tokens in the set
@e2e exclude covered by tests/vitest/admin-code-blocks.spec.js::reads the set tokens first and Nextcloud variables as fallback (vitest)
- GIVEN an active set that declares no code-block token
- WHEN an administrator opens Environment marker in the light and in the dark theme
- THEN the occ command and the config.php line MUST have Nextcloud's `--color-background-dark` as background and `--color-main-text` as text colour

#### Scenario: The set's code-block tokens show through
@e2e exclude covered by tests/vitest/admin-code-blocks.spec.js::reads the set tokens first and Nextcloud variables as fallback (vitest)
- GIVEN an active set that declares `--utrecht-code-block-background-color: magenta`, `--utrecht-code-block-color: white` and `--nldesign-component-code-block-border-color: cyan`
- WHEN an administrator opens any panel with a code block
- THEN every code block MUST have a magenta background, white text and a cyan border
