---
status: in-progress
---

# Component Tokens Specification

## Purpose
Introduces component-level NL Design System tokens using the `--nldesign-component-*` prefix, with a temporary bridge file that maps the current `--utrecht-*` component tokens to the nldesign namespace.

## Requirements

### Requirement: NLDesign Component Token Prefix
All component-level tokens MUST use the `--nldesign-component-*` prefix for consistency with the rest of the nldesign token system.

#### Scenario: Button component token
@e2e exclude covered by tests/vitest/componentTokenBridge.spec.js::maps a button token to the Utrecht token of the same name (vitest)
- GIVEN the NL Design System defines `--utrecht-button-primary-action-background-color`
- WHEN it is used in the nldesign system
- THEN it MUST be available as `--nldesign-component-button-primary-action-background-color`

#### Scenario: Heading component token
@e2e exclude covered by tests/vitest/componentTokenBridge.spec.js::maps a heading token to the Utrecht token of the same name (vitest)
- GIVEN the NL Design System defines `--utrecht-heading-1-font-size`
- WHEN it is used in the nldesign system
- THEN it MUST be available as `--nldesign-component-heading-1-font-size`

### Requirement: Utrecht Bridge File
The system MUST include a `utrecht-bridge.css` file that maps `--utrecht-*` component tokens to `--nldesign-component-*` tokens.

#### Scenario: Bridge maps Utrecht tokens to nldesign
@e2e exclude covered by tests/vitest/componentTokenBridge.spec.js::reads --utrecht-button-border-radius first, so a set that defines it wins (vitest)
- GIVEN an organization token set defines `--utrecht-button-border-radius: 4px`
- WHEN the CSS is loaded with the bridge file
- THEN `--nldesign-component-button-border-radius` MUST resolve to `4px`

#### Scenario: Bridge falls back to defaults
@e2e exclude covered by tests/vitest/componentTokenBridge.spec.js::falls back to the same value defaults.css declares when the Utrecht token is absent (vitest)
- GIVEN an organization token set does NOT define `--utrecht-button-border-radius`
- WHEN the CSS is loaded with the bridge file
- THEN `--nldesign-component-button-border-radius` MUST fall back to the value from `defaults.css`

#### Scenario: Bridge file is clearly marked as temporary
@e2e exclude covered by tests/vitest/componentTokenBridge.spec.js::says in its header that it is temporary and can go once the design system has a vendor-neutral prefix (vitest)
- GIVEN a developer opens `utrecht-bridge.css`
- WHEN they read the file header
- THEN the header MUST contain a comment explaining that this file is temporary
- AND it MUST state that the file can be removed when the NL Design System adopts a vendor-neutral prefix
- AND it MUST reference the NL Design System themes repository

### Requirement: Component Token Categories
The system MUST support component tokens for the following NL Design System component types.

#### Scenario: Button tokens
@e2e exclude covered by tests/vitest/componentTokenSpecScenarios.spec.js::supports the button tokens and their state variants (vitest), which declares every button token and state variant the scenario lists; also covered by tests/vitest/componentTokenCategories.spec.js (vitest): the Utrecht bridge and the defaults declare a `--nldesign-component-*` token for every property and state this scenario names; a stylesheet declaration, not a browser state
- GIVEN the NL Design System defines button component tokens
- WHEN the nldesign app processes them
- THEN it MUST support tokens for: background-color, color, border-radius, border-width, border-color, font-family, font-size, padding, and state variants (hover, active, disabled, focus, primary-action, secondary-action)

#### Scenario: Form input tokens
@e2e exclude covered by tests/vitest/componentTokenSpecScenarios.spec.js::supports the textbox, form field, select and fieldset tokens with their states (vitest), which declares the textbox states, the form field, select focus and fieldset tokens; also covered by tests/vitest/componentTokenCategories.spec.js (vitest): the Utrecht bridge and the defaults declare a `--nldesign-component-*` token for every property and state this scenario names; a stylesheet declaration, not a browser state
- GIVEN the NL Design System defines form input component tokens
- WHEN the nldesign app processes them
- THEN it MUST support tokens for: textbox, form-field, form-select, and form-fieldset components
- AND the textbox MUST support state variants (focus, hover, disabled, invalid), and form-select a focus variant

#### Scenario: Typography tokens
@e2e exclude covered by tests/vitest/componentTokenSpecScenarios.spec.js::supports four tokens for each heading level and the paragraph tokens (vitest), which declares font size, weight, line height and color for headings 1 to 6 and the three paragraph tokens; also covered by tests/vitest/componentTokenCategories.spec.js (vitest): the Utrecht bridge and the defaults declare a `--nldesign-component-*` token for every property and state this scenario names; a stylesheet declaration, not a browser state
- GIVEN the NL Design System defines heading and paragraph component tokens
- WHEN the nldesign app processes them
- THEN it MUST support tokens for heading levels 1-6 (font-size, font-weight, line-height, color)
- AND it MUST support paragraph tokens (font-size, line-height, color)

#### Scenario: Additional component tokens
@e2e exclude covered by tests/vitest/utrechtBridgeCategories.spec.js::reads a token for %s (link, table, badge, separator, ordered list, unordered list) (vitest)
- GIVEN the NL Design System defines tokens for link, table, badge, separator, ordered-list, and unordered-list
- WHEN the nldesign app processes them
- THEN these MUST be available as `--nldesign-component-{component}-*` tokens

### Requirement: Component Token Defaults
All component tokens MUST have sensible default values in `defaults.css`.

#### Scenario: Component token defaults reference brand tokens
@e2e exclude covered by tests/vitest/utrechtBridge.spec.js::defaults the primary button to the brand colour (vitest)
- GIVEN `defaults.css` defines `--nldesign-component-button-primary-action-background-color`
- WHEN no organization token overrides it
- THEN it MUST default to `var(--nldesign-color-primary)` (referencing the brand token)

#### Scenario: Component token defaults are self-consistent
@e2e exclude covered by tests/vitest/componentTokenSpecScenarios.spec.js::gives every default a value of its own that never points at another component token that is missing (vitest), which asserts no default is empty and none reads a component token defaults.css does not declare
- GIVEN `defaults.css` defines all component token defaults
- WHEN loaded without any organization token file
- THEN all components MUST render with visually consistent styling using the default brand tokens

### Requirement: Every themable internal variable has a token
For every inventory entry of class `component`, `slot` or `conduction` whose status is not `excluded`, the token registry MUST expose one token, named `--nldesign-nc-<name>` for Nextcloud entries and `--nldesign-cn-<name>` for Conduction entries.

@e2e exclude Registry content; the browser-visible effect is tested by the two "reaches" requirements below.

#### Scenario: A date picker variable has a token
@e2e exclude registry content with no page of its own; PHPUnit tests/Unit/Service/InternalScopesServiceTest.php::testTheRegistryHoldsEveryInternalTokenAndNoRuntimeOne (phpunit: `--nldesign-nc-dp-hover-color` is in the registry, editable, and its owner is `dp`) and tests/Unit/Service/TokenRegistryTest.php::testInternalTokensCoverComponentAndConductionVariablesButNotRuntimeOnes
- GIVEN the inventory lists `--dp-hover-color` with class `component` and status `settable`
- WHEN the token registry is read
- THEN it MUST contain `--nldesign-nc-dp-hover-color`
- AND the entry MUST name the date picker as its owner

#### Scenario: A KPI tile variable has a token
@e2e exclude registry content with no page of its own; PHPUnit tests/Unit/Service/InternalScopesServiceTest.php::testTheRegistryHoldsEveryInternalTokenAndNoRuntimeOne (phpunit: `--nldesign-cn-kpi-accent` is in the registry and stands for `--cn-kpi-accent`) and tests/Unit/Service/TokenRegistryTest.php::testInternalTokensCoverComponentAndConductionVariablesButNotRuntimeOnes
- GIVEN the inventory lists `--cn-kpi-accent` with class `conduction`
- WHEN the token registry is read
- THEN it MUST contain `--nldesign-cn-kpi-accent`

#### Scenario: A runtime variable has no token
@e2e exclude registry content with no page of its own; PHPUnit tests/Unit/Service/InternalScopesServiceTest.php::testTheRegistryHoldsEveryInternalTokenAndNoRuntimeOne (phpunit: no registry token stands for `--systemtag-color` and `--nldesign-nc-systemtag-color` is not editable) and tests/Unit/Service/TokenRegistryTest.php::testInternalTokensCoverComponentAndConductionVariablesButNotRuntimeOnes
- GIVEN the inventory lists `--systemtag-color`, which the Files app writes with `setProperty`, with class `runtime`
- WHEN the token registry is read
- THEN it MUST NOT contain a token for `--systemtag-color`

### Requirement: An unset internal token leaves the component untouched
A component MUST render exactly as Nextcloud or the shared library styles it when none of its internal tokens is set.

#### Scenario: Code highlighting with no tokens set
@e2e exclude covered by tests/Unit/Service/InternalScopesUnsetTokenTest.php::testCodeHighlightingWithNoTokensSetKeepsNextcloudsColours (phpunit; no --hljs-* declaration from the internal scopes or any shipped stylesheet)
- GIVEN the active set declares no `--nldesign-nc-hljs-*` token
- WHEN a code block renders in the Text app
- THEN every syntax colour MUST equal Nextcloud's own

#### Scenario: A slot with no token set uses the component's fallback
@e2e exclude covered by tests/Unit/Service/InternalScopesUnsetTokenTest.php::testAMediaSlotWithNoTokenSetIsLeftToThePlayersFallback (phpunit; nothing thematiq emits or ships declares the slot, so the player's own fallback paints)
- GIVEN the media player reads `var(--plyr-audio-control-background-hover, <fallback>)` and nothing declares it
- AND no set declares `--nldesign-nc-plyr-audio-control-background-hover`
- WHEN an audio control is hovered
- THEN its background MUST be the player's own fallback

### Requirement: A set internal token reaches its component
When a set or the admin gives an internal token a value, the component MUST render with it, whether the component only reads the variable or declares it on its own element.

#### Scenario: A read-only slot is reached
@e2e exclude covered by tests/Unit/Service/InternalScopesServiceTest.php::testASetTokenAndAnOverrideProduceExactlyTwoRules (phpunit)
- GIVEN a set declares `--nldesign-nc-plyr-audio-control-background-hover: #f4f1ea`
- WHEN an audio control is hovered
- THEN its background MUST be `#f4f1ea`

#### Scenario: A variable the component declares itself is reached
@e2e exclude covered by tests/Unit/Service/InternalScopesServiceTest.php::testASetTokenAndAnOverrideProduceExactlyTwoRules (phpunit)
- GIVEN the date picker declares `--dp-hover-color` on its own element
- AND the admin sets `--nldesign-nc-dp-hover-color` to `#e8eef5`
- WHEN a date in the picker is hovered
- THEN its hover background MUST be `#e8eef5`

#### Scenario: A Conduction dashboard tile is reached
@e2e exclude covered by tests/Unit/Service/InternalScopesServiceTest.php::testAnOverrideSaveIsReflectedOnTheNextBuild (phpunit)
- GIVEN a set declares `--nldesign-cn-kpi-accent: #24578f`
- WHEN a Conduction app shows a KPI tile
- THEN the tile's accent MUST be `#24578f`

### Requirement: Internal scopes are built only for set tokens
The internal scopes MUST contain a rule only for internal tokens that the active set or the admin overrides give a value, MUST be built from the set's files and the overrides at render time, and MUST contain no value from either, only `var()` references to the token.

@e2e exclude Rule content; the visible effect is covered by "A variable the component declares itself is reached".

#### Scenario: Saving an override changes the next render
@e2e exclude covered by tests/Unit/Service/InternalScopesServiceTest.php::testAnOverrideSaveIsReflectedOnTheNextBuild (phpunit; the build after an override save holds both rules)
- GIVEN the active set gives one internal token a value
- WHEN the admin saves an override for `--nldesign-cn-kpi-accent`
- THEN the next render's internal scopes MUST hold both rules

#### Scenario: Nothing set means no rule
@e2e exclude covered by tests/Unit/Service/InternalScopesServiceTest.php::testNothingSetMeansNoRules (phpunit)
- GIVEN neither the active set nor the overrides declare an internal token
- WHEN the internal scopes are built
- THEN they MUST be empty

#### Scenario: A token set only in the dark file leaves light alone
@e2e exclude covered by tests/Unit/Service/InternalScopesServiceTest.php::testATokenDeclaredOnlyInDarkAppliesOnlyInTheDarkScopes (phpunit)
- GIVEN the set's dark variant gives `--nldesign-nc-dp-hover-color` a value and its light file does not
- WHEN the page renders in the light theme
- THEN the date picker MUST keep its own hover colour
- AND in the dark theme it MUST use the set's value

### Requirement: The brand primary can drive every component
The admin settings MUST offer one switch, "Let the primary colour drive every component", stored as the app config key `primary_drives_components` and off by default. While it is on, every component token flagged `primary` in `scripts/mapping/component-tokens.json` MUST resolve to the brand value it would take with no per-component value set, and the token editor MUST lock the controls of those tokens. Stored per-component values MUST be kept, so switching it off restores them. Brand tokens and component tokens not flagged `primary` MUST stay editable.

Code today: the checkbox in `templates/settings/admin.php` (`nldesign-primary-drives-components`), saved by `js/admin.js` through `POST /settings/primary-drives-components` (`lib/Controller/SettingsController.php` `setPrimaryDrivesComponentsSetting`, admin only, audit-logged as `toggle_changed`); `lib/Service/CssInjectionService.php` emits `css/primary-lock.css` (generated by `scripts/generate-component-scopes.mjs`) after the overrides and custom CSS while the key is `1`; `js/admin.js` `isTokenLocked()` and `lockReason()` disable a locked row and say why; the key travels in the configuration bundle (`lib/Service/ConfigBundleService.php`) and in theme versions (`lib/Service/ThemeVersionRestoreService.php`).

@e2e exclude Covered by unit tests (tests/Unit/Service/CssInjectionServiceTest.php, tests/Unit/Controller/SettingsControllerEndpointsTest.php, tests/vitest/admin-token-editor.spec.js); no Playwright spec drives the switch yet.

#### Scenario: Off by default leaves stored component colours alone
@e2e exclude covered in part by tests/Unit/Service/CssInjectionServiceTest.php::testConditionalStylesheetsAbsentWhenDisabled (phpunit; with the setting never written, `css/primary-lock.css` is not emitted. That the stored login button colour then paints is the unchanged cascade of the overrides file and needs a rendered page)
- GIVEN `primary_drives_components` was never set
- AND the admin stored a background colour for the login button
- WHEN a page renders
- THEN the login button MUST use the stored colour
- AND `css/primary-lock.css` MUST NOT be on the page

#### Scenario: Switching it on makes the primary win
@e2e exclude covered by tests/Unit/Service/CssInjectionServiceTest.php::testPrimaryLockEmittedLastWhenTheSettingIsOn (phpunit; primary-lock.css is emitted after the overrides and custom CSS)
- GIVEN the admin stored a background colour for the login button
- WHEN the admin ticks "Let the primary colour drive every component"
- THEN the setting MUST be saved as `1`
- AND the next page MUST load `css/primary-lock.css` after the overrides and custom CSS
- AND the login button MUST take the brand primary element colour

#### Scenario: Locked controls say why
@e2e exclude covered by tests/vitest/admin-token-editor.spec.js::locks only the primary-owned component rows; radius, weight, duration and the brand stay editable (vitest)
- GIVEN the switch is on
- WHEN the admin opens the token editor
- THEN the colour rows of tokens flagged `primary` MUST be disabled
- AND each MUST explain that the primary color drives it and how to switch that off
- AND a component token not flagged `primary`, such as a border radius, MUST stay editable

#### Scenario: Switching it off restores the stored values
@e2e exclude covered by tests/vitest/admin-token-editor.spec.js::unlocks them in place when the setting is switched off (vitest; the editor side only, the stylesheet side has no test yet)
- GIVEN the switch is on and a login button colour is stored
- WHEN the admin unticks the switch
- THEN `css/primary-lock.css` MUST no longer be emitted
- AND the login button MUST use the stored colour again

#### Scenario: Only an admin can change it
- GIVEN a user who is not an admin of the theming settings
- WHEN they post to `/settings/primary-drives-components`
- THEN the request MUST be refused and the setting MUST stay unchanged

#### Scenario: The switch travels with the theme
@e2e exclude covered by tests/Unit/Service/ConfigBundleServiceTest.php::testPrimaryDrivesComponentsSurvivesExportAndImport (phpunit)
- GIVEN the switch is on
- WHEN the admin exports the configuration bundle and imports it on another instance
- THEN `config.primaryDrivesComponents` MUST be `true` in the bundle
- AND the importing instance MUST store `primary_drives_components` as `1`

### Requirement: Workplace Component Tokens
`scripts/mapping/component-tokens.json` MUST carry these tokens, and `css/component-scopes.css`
MUST apply them:

- `--nldesign-component-navigation-active-color`: the selected navigation entry's label and icon.
- `--nldesign-component-navigation-badge-background-color` and `-badge-color`: the count badge of a navigation entry, and its number.
- `--nldesign-component-content-card-shadow-color`: the shadow colour inside the content.
- `--nldesign-component-content-surface-background-color`: the surface cards sit on.
- `--nldesign-component-status-badge-{info,success,warning,error}-background-color` and `-color`: the tint and the label of a status pill.

No stylesheet MUST declare any of them by default. With a token unset, its rule MUST resolve to
the value the element had before the rule existed.

#### Scenario: An unset token changes nothing
@e2e exclude Generator logic: tests/vitest/componentScopesGenerator.spec.js resolves each new rule with the token unset
- GIVEN a set that declares none of the new tokens
- WHEN each new rule is resolved
- THEN every redirected variable MUST equal its captured global, or the broader token the rule names as its fallback

#### Scenario: The badge is coloured in the navigation only
@e2e exclude Generator logic: tests/vitest/componentScopesGenerator.spec.js reads the generated selectors
- GIVEN `--nldesign-component-navigation-badge-background-color` is set
- WHEN the generated rules are read
- THEN the redirect MUST be scoped to a counter inside the app navigation, and a counter elsewhere MUST keep its own value

### Requirement: A Surface Token Does Not Reach The Cards
A token flagged `selfOnly` MUST redirect its variable on the component itself and MUST hand the
captured global back to the component's children, in a rule with no specificity.

#### Scenario: Cards keep the main background
@e2e exclude Generator logic: tests/vitest/componentScopesGenerator.spec.js reads the generated rules
- GIVEN the content surface token is set to a grey
- WHEN the generated rules are read
- THEN the content MUST read the grey for `--color-main-background`
- AND its children MUST read the captured global again

### Requirement: A Refining Token Falls Back To The Token It Refines
A token that names a `fallback` token MUST try that token before the captured global. A token
that names `alsoGlobals` MUST redirect each of those variables too.

#### Scenario: The selected entry keeps the navigation label colour
@e2e exclude Generator logic: tests/vitest/componentScopesGenerator.spec.js reads the generated declaration
- GIVEN a set that sets `--nldesign-component-navigation-color` and not the active colour
- WHEN the selected entry's rule is resolved
- THEN its label MUST still read `--nldesign-component-navigation-color`

#### Scenario: The old mapping generates the same files
@e2e exclude Generator logic: tests/vitest/componentScopesGenerator.spec.js runs the generator over a mapping without the new fields
- GIVEN a mapping that uses none of `selfOnly`, `fallback` and `alsoGlobals`
- WHEN the generator runs
- THEN it MUST emit no restore rule and no nested fallback

### Requirement: Component Tokens Are Declared As Data
The component token layer MUST be defined in `scripts/mapping/component-tokens.json`, and both
the PHP registry and the CSS generator MUST read that file rather than restate it.

#### Scenario: One table, two runtimes
@e2e exclude covered by tests/Unit/Service/ComponentTokenTableTwoRuntimesTest.php::testEveryTableTokenIsEditableAndAppliedByAScopeRule (phpunit; every token of the mapping table is an editor row and is read by a rule in css/component-scopes.css)
- GIVEN a component token is added to the mapping table
- WHEN the registry is built and the stylesheets are regenerated
- THEN the token MUST be editable in the admin panel
- AND a scope rule applying it MUST appear in `css/component-scopes.css`

#### Scenario: Two tokens may not claim one global
@e2e exclude Build-time refusal of the generator, no page involved: scripts/generate-component-scopes.mjs stops with "a component maps two tokens onto one global" and names both tokens; it runs in npm run test:component-scopes
- GIVEN a component maps two of its tokens onto the same Nextcloud variable
- WHEN `scripts/generate-component-scopes.mjs` runs
- THEN it MUST refuse to emit and MUST name both tokens
- BECAUSE the rule would declare one property twice and the second would silently win

#### Scenario: The committed stylesheets are drift-checked
@e2e exclude Build-time check of the committed file, no page involved: npm run test:component-scopes (scripts/generate-component-scopes.mjs --check) fails and prints the first difference at its line
- GIVEN the mapping table has changed and the stylesheets have not been regenerated
- WHEN `npm run test:component-scopes` runs
- THEN it MUST fail and MUST report the first differing line

### Requirement: A Component Token Reaches Only Its Own Component
`css/component-scopes.css` MUST redeclare the Nextcloud variable a component consumes inside
that component's own subtree, so that setting a component token repaints that component and no
other.

#### Scenario: Two components sharing one global move independently
@e2e exclude covered by tests/vitest/componentScopesSharedGlobal.spec.js::the login button takes its own token while every other primary button keeps the brand (vitest; resolves the custom-property cascade of css/component-scopes.css on a login page and an app page)
- GIVEN `--nldesign-component-login-button-background-color` is set
- AND `--nldesign-component-button-primary-action-background-color` is not
- WHEN the login page and an app page are rendered
- THEN the login button MUST take the new colour
- AND every other primary button MUST keep the brand colour

#### Scenario: An unset component token is indistinguishable from stock
@e2e exclude covered by tests/vitest/componentScopesUnsetIsStock.spec.js::an unset component token is indistinguishable from stock (vitest; evaluates every scope rule of css/component-scopes.css with no component token set)
- GIVEN no component token is declared or stored
- WHEN any page is rendered
- THEN every component MUST resolve to the same value it had before this layer existed

#### Scenario: The scope does not need to outrank the brand layer
@e2e exclude covered by tests/vitest/componentScopesSharedGlobal.spec.js::the scope does not need to outrank the brand layer: a token wins over an !important global on :root without !important of its own (vitest)
- GIVEN `custom-overrides.css` declares a global at `:root` with `!important`
- AND a component scope declares the same variable on the component's root
- WHEN the component is rendered
- THEN the component's own declaration MUST win, without `!important`
- BECAUSE an inherited value is only used by an element that has no declaration of its own

### Requirement: The Fallback Is Captured, Not Self-Referential
The scope rules MUST fall back to a `--thematiq-global-*` copy of the global captured on
`body` (and again on `#nldesign-preview`, where unsaved token-editor edits live), and MUST NOT
reference the global they are redeclaring. The capture is on `body`, not `:root`, because every
design system declares the Nextcloud globals on `body` while core declares its own on `:root`;
a `:root` capture would copy core's value instead of the token set's.

#### Scenario: The capture avoids the cycle

@e2e exclude generated stylesheet, no page of its own; covered by tests/vitest/componentScopesGenerator.spec.js 'falls back to the captured global, or to the token it refines' (vitest)

- GIVEN a scope rule needs the brand value as its fallback
- WHEN `css/component-scopes.css` is generated
- THEN the fallback MUST be `var(--thematiq-global-<name>)`
- AND the `body, #nldesign-preview` capture block MUST declare that name as `var(--<name>)` (through its settable token where it has one)

#### Scenario: The capture loses to an admin override
@e2e exclude covered by tests/vitest/componentScopesUnsetIsStock.spec.js::the capture loses to an admin override: a component with no token of its own takes the admin value (vitest; evaluates every scope rule of css/component-scopes.css with no component token set)
- GIVEN an admin sets a brand global in the token editor
- WHEN a component with no component token of its own is rendered
- THEN it MUST take the admin's value

### Requirement: Component Tokens Are Declared By The Design System, Not The Scope Layer
`css/component-scopes.css` MUST NOT declare a component token. Declarations MUST live in a
design system's own defaults.

#### Scenario: The layer is safe under a design system that knows nothing about it
@e2e exclude a static property of the shipped stylesheets, the same on every page and instance; tests/vitest/componentScopesUnknownDesignSystem.spec.js (vitest) reads css/component-scopes.css, scripts/mapping/component-tokens.json and each design system's stylesheets from design-systems.json, and asserts no component token is declared under the three systems, every scope rule reads a component token with a fallback to the captured global (or the token's own body capture), and the one fallback-less paint (login card edge) computes to core's border-less stock.
- GIVEN the active design system is `none`, `summer-breeze` or `high-contrast`
- WHEN a page is rendered with the component scopes loaded
- THEN every component token MUST be undefined, or, inside a scope that maps one component's
  token onto another (the login button, the dialog confirm), resolve through that token to the
  same captured value
- AND every component MUST render exactly as it would without the layer
- NOTE `lasuite` and `cunningham` take part: css/systems/lasuite/bridge.css declares eight
  button and text-box component tokens, which is this requirement's "the design system's own
  defaults"

### Requirement: The Registry Carries Both Layers
`TokenRegistry::getTokens()` MUST return Nextcloud's globals AND the component tokens, each
carrying the component it belongs to and whether the brand primary used to drive it.

#### Scenario: A token says which layer it is in
@e2e exclude covered by tests/Unit/Service/TokenRegistryTest.php::testAComponentTokenIsGroupedUnderItsComponentId (phpunit)
- GIVEN the registry is requested
- WHEN a token is read
- THEN a Nextcloud global MUST carry `group: "brand"`
- AND a component token MUST carry the component's id as its `group`

#### Scenario: A missing table is not a broken panel
@e2e exclude covered by tests/Unit/Service/TokenRegistryMissingTableTest.php::testABrokenTableLeavesBrandTokensEditableAndTheComponentLayerEmpty (phpunit)
- GIVEN `scripts/mapping/component-tokens.json` is absent or malformed
- WHEN the token editor loads
- THEN the brand tokens MUST still be editable
- AND the component layer MUST be empty rather than an error

### Requirement: The Brand Primary May Be Given Its Reach Back, Deliberately
The `primary_drives_components` appconfig MUST default to off. While it is on, every component
token flagged `primary` MUST resolve to the captured brand value, and its editor row MUST
render disabled.

#### Scenario: Off is a no-op on an instance that never themed a component
@e2e exclude covered by tests/vitest/componentScopesUnsetIsStock.spec.js::off is a no-op on an instance that never themed a component: every primary-coloured component resolves to the brand primary (vitest; evaluates every scope rule of css/component-scopes.css with no component token set)
- GIVEN no per-component value has ever been stored
- WHEN the setting is off
- THEN every component MUST render in the brand primary
- BECAUSE the component defaults already resolve to it

#### Scenario: On overrules a stored per-component value
@e2e exclude covered by tests/Unit/Service/CssInjectionServiceTest.php::testPrimaryLockEmittedLastWhenTheSettingIsOn (phpunit)
- GIVEN a per-component colour is stored in `custom-overrides.css`
- WHEN the setting is on
- THEN `css/primary-lock.css` MUST be emitted after `custom-overrides.css`
- AND the component MUST render in the brand primary

#### Scenario: On does not destroy what it overrules
@e2e exclude covered by tests/Unit/Controller/SettingsControllerEndpointsTest.php::testATogglePersistsEchoesAndAuditsThePreviousValue (phpunit: the switch stores only its flag, the overrides file is untouched) and tests/Unit/Service/CssInjectionServiceTest.php::testConditionalStylesheetsAbsentWhenDisabled (phpunit: off emits no primary-lock, so the stored values apply again)
- GIVEN the setting is turned on and then off again
- WHEN the page is rendered
- THEN the previously stored per-component values MUST take effect again

#### Scenario: Only the tokens the primary owns are locked
@e2e exclude covered by tests/vitest/admin-token-editor.spec.js::locks only the primary-owned component rows; radius, weight, duration and the brand stay editable (vitest; the brand rows sit behind the separate base-token opt-in, which the test takes first)
- GIVEN the setting is on
- WHEN the token editor renders
- THEN the rows for `primary`-flagged component tokens MUST be disabled
- AND rows for radii, font weights and durations MUST stay editable
- AND the brand globals MUST stay editable, because the setting exists to make them win

### Requirement: No Playground Chip May Write A Nextcloud Global
Every token named by a component chip in `js/playground/components.json` MUST be a component
token.

#### Scenario: A chip reaches its own component
@e2e exclude covered by tests/vitest/playgroundInventory.spec.js::reaches the primary button through its own component tokens only (vitest)
- GIVEN the `Primary button` chip
- WHEN its rows are read
- THEN every token MUST be a `--nldesign-component-*` name
- AND none MUST be `--color-primary-element`

#### Scenario: The brand globals stay reachable, from the list rather than a chip
@e2e exclude covered by tests/vitest/playgroundInventory.spec.js::reaches every component token the editor can write (vitest)
- GIVEN a Nextcloud global carried by the registry
- WHEN the inventory coverage guard runs
- THEN the global MUST be exempt from the chip-coverage rule
- AND it MUST remain editable from the token editor's four-tab list

### Requirement: Each Conduction Component Token Has A Recorded Reach

The app MUST record, for every `--nldesign-cn-*` token of the internal token map, what a token set
can do for it: `follows` when the library's own value reads a Nextcloud variable the design system
maps from a set token, `literal` when that value is a size, weight or ratio, and `use-site` when the
library declares the variable nowhere and reads it with a fallback. The record SHALL be proved against
the inventory and the design system's stylesheet, never asserted.

#### Scenario: The record covers the inventory
@e2e exclude covered by tests/vitest/conductionTokenReach.spec.js::covers every Conduction token of the inventory and nothing else (vitest)

- GIVEN the internal token map
- WHEN its tokens owned by the shared library are listed
- THEN the record holds exactly those tokens
- AND each has one of the three reaches

#### Scenario: A token that follows the set is proved to
@e2e exclude covered by tests/vitest/conductionTokenReach.spec.js::proves a token that follows the set: its stock value reads a Nextcloud variable the design system maps from a set token (vitest)

- GIVEN a token recorded as `follows`
- WHEN its stock value and `css/systems/nldesign/theme.css` are read
- THEN the stock value reads the Nextcloud variable the record names
- AND the stylesheet maps that variable from the set token the record names

### Requirement: A Token With Variants Is Not Declared By A Shipped Stylesheet

A Conduction component token the library declares on more than one selector carries one value per
state. A shipped token set or design system stylesheet MUST NOT declare such a token, because the
internal scopes write a declared value onto every one of those selectors.

#### Scenario: The status colours keep their own values
@e2e exclude covered by tests/vitest/conductionTokenReach.spec.js::the recorded reach of the Conduction component tokens keeps a token with variants out of every shipped stylesheet, where one value would replace all of them (vitest)

- GIVEN `--nldesign-cn-kpi-accent` and `--nldesign-cn-forms-status`
- WHEN every stylesheet under `css/` is searched
- THEN none declares either token
- AND a KPI tile marked as an error keeps the error colour of the set

### Requirement: Each Nextcloud internal token has a recorded reach

The app MUST record, for every Nextcloud component and slot token of the internal token map, what
a token set can do for it: `follows` when the stock value reads a Nextcloud variable the design
system maps from a set token, `literal` when the stock value is fixed (a colour included),
`use-site` when nothing declares the variable, and `unmapped` when the stock value reads only
variables no set token drives. A token whose stock value reads only other internal tokens SHALL
take the reach of the first one it reads. The record SHALL be proved against the inventory and the
design system's stylesheet, never asserted.

@e2e exclude Record content; nothing on screen changes, and tests/vitest/nextcloudTokenReach.spec.js proves every entry.

#### Scenario: The record covers the inventory (each Nextcloud internal token has a recorded reach)
@e2e exclude covered by tests/vitest/nextcloudTokenReach.spec.js::covers every Nextcloud component and slot token of the inventory and nothing else and ::gives each token one of the four reaches (vitest)

- GIVEN the internal token map
- WHEN its Nextcloud component and slot tokens are listed
- THEN the record holds exactly those tokens
- AND each has one of the four reaches

#### Scenario: A fixed colour counts as literal
@e2e exclude covered by tests/vitest/nextcloudTokenReach.spec.js::records the fixed colours of the PDF viewer, code highlighting and the date picker as literal (vitest)

- GIVEN a PDF viewer, code highlighting or date picker token whose stock value is a fixed colour
- WHEN the record is read
- THEN the token is recorded as `literal`, not as a gap a set must fill

#### Scenario: A token that reads another internal token inherits its reach
@e2e exclude covered by tests/vitest/nextcloudTokenReach.spec.js::records the fixed colours of the PDF viewer, code highlighting and the date picker as literal and ::gives a token that reads only other internal tokens the reach of the first one it reads (vitest; the first asserts `--nldesign-nc-alt-text-active-bg-color` is literal and names `--nldesign-nc-alt-text-opacity`)

- GIVEN `--nldesign-nc-alt-text-active-bg-color`, whose stock value reads `--alt-text-opacity`
- WHEN the record is read
- THEN the token is recorded as `literal`
- AND it names `--nldesign-nc-alt-text-opacity` as the token it inherits from
