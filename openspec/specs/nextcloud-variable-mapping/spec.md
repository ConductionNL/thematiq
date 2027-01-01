---
status: in-progress
---

# Nextcloud Variable Mapping Specification

## Purpose
Provides a complete, audited mapping between all Nextcloud CSS custom properties and `--nldesign-*` design tokens, with comprehensive documentation and a defaults layer that ensures all tokens always have a value.

## Requirements

### Requirement: Complete Nextcloud Variable Audit
The system MUST account for every CSS custom property in the generated Nextcloud variable inventory, covering the theming app's vocabulary, the properties Nextcloud's shipped code reads, and the Conduction `--cn-*` layer.

#### Scenario: All Nextcloud variables are accounted for
@e2e exclude covered by tests/vitest/nextcloudVariableInventory.spec.js (vitest, `npm run test:inventory`): every inventory entry has a status and every excluded entry a reason; an inventory check, not a browser state.
- GIVEN the inventory lists every custom property of the supported Nextcloud release
- WHEN `npm run test:inventory` runs
- THEN every entry MUST have a status of `mapped`, `settable` or `excluded`
- AND every `excluded` entry MUST carry a reason

#### Scenario: New Nextcloud variable is added upstream
@e2e exclude covered in part by tests/vitest/nextcloudVariableInventory.spec.js (vitest): an inventory entry without a status fails the suite, and the generated mappings page must match the inventory. Not run here: regenerating the inventory from a newer Nextcloud release.
- GIVEN Nextcloud adds a new CSS custom property in a future release
- WHEN the inventory is regenerated from that release
- THEN `npm run test:inventory` MUST fail until the new property has a status
- AND `mappings.md` MUST be regenerated to include it

### Requirement: Overrides CSS Structure
Every `theme` entry in the Nextcloud variable inventory MUST be either mapped to a `--nldesign-*` token, settable through a `--nldesign-*` token, or excluded with a reason, and no `theme` entry outside the `icon` class MUST be excluded.

@e2e exclude The four scenarios below assert stylesheet content and the inventory status; the observable effect of a settable variable is proven in the browser by "A settable variable keeps Nextcloud's value until set" and "A set value reaches the page".

#### Scenario: Mapped variable
@e2e exclude read from the stylesheets, not the page; covered by tests/vitest/nextcloudVariableMappingLayers.spec.js (overrides carry !important) (vitest)
- GIVEN a Nextcloud CSS variable that has an appropriate NL Design equivalent
- WHEN the `overrides.css` is loaded
- THEN the variable MUST be overridden using `var(--nldesign-*)` syntax with `!important`

#### Scenario: Unmapped variable
- GIVEN a Nextcloud CSS variable that has no NL Design equivalent, such as `--color-mark`
- WHEN the theme stylesheets are loaded
- THEN the variable MUST be redeclared from an `--nldesign-nc-*` token that has no default value
- AND the redeclaration MUST fall back to the value Nextcloud declared for the current theme

#### Scenario: Intentionally unoverridden variable
- GIVEN a Nextcloud CSS variable that Nextcloud calculates per theme, such as `--color-text-selection`
- WHEN the theme stylesheets are loaded
- THEN the variable MUST be settable in the same way as an unmapped variable
- AND the reason it was once left alone MUST be kept as the token's note for theme authors

#### Scenario: Excluded variable
@e2e exclude an inventory guard over the stylesheets, no page of its own; covered by tests/vitest/nextcloudVariableInventory.spec.js::excludes every icon entry with a reason, and no thematiq stylesheet assigns one (vitest)
- GIVEN a Nextcloud CSS variable whose inventory class is `icon`
- WHEN the inventory guard runs
- THEN the variable MUST carry status `excluded` with a reason
- AND no thematiq stylesheet MUST assign it

### Requirement: Defaults CSS Layer
The system MUST include a `defaults.css` file that defines sensible default values for ALL `--nldesign-*` tokens.

#### Scenario: Token has no organization-specific override
@e2e exclude covered by tests/vitest/nldesignDefaultsLayer.spec.js (vitest): a shipped set leaves the favourite colour out and defaults.css declares it; the cascade itself is plain CSS.
- GIVEN an organization token set that does not define `--nldesign-color-favorite`
- WHEN the CSS is loaded in order (defaults, then the token set)
- THEN `--nldesign-color-favorite` MUST have the default value from `defaults.css`

#### Scenario: Token is overridden by organization
@e2e exclude covered by tests/vitest/nldesignDefaultsLayer.spec.js (vitest): Amsterdam declares its own primary colour, and it differs from the default.
- GIVEN an organization token set that defines `--nldesign-color-primary` (e.g. Gemeente Amsterdam: `#004699`)
- WHEN the CSS is loaded in order
- THEN `--nldesign-color-primary` MUST have the token set's value (`#004699`), overriding the default

#### Scenario: New nldesign token is added
@e2e exclude read from the stylesheets, not the page; covered by tests/vitest/nextcloudVariableMappingLayers.spec.js (every directly mapped token has a default) (vitest)
- GIVEN a developer adds a new `--nldesign-*` token
- WHEN they update the system
- THEN the new token MUST be added to `defaults.css` with a default value
- AND existing organization token sets MUST continue to work without modification

### Requirement: Mappings Documentation
The system MUST include a `mappings.md` file, generated from the inventory, documenting the relationship between every inventory entry and thematiq.

#### Scenario: Developer looks up a Nextcloud variable
- GIVEN a developer wants to know how thematiq handles `--color-primary-element`
- WHEN they open `mappings.md`
- THEN they MUST find a row with the variable name, its class, its status, its `--nldesign-*` token if any, and the owning component

#### Scenario: Unmapped variable in documentation
- GIVEN an inventory entry has status `excluded`
- WHEN the developer looks it up in `mappings.md`
- THEN the row MUST show `excluded`
- AND the row MUST show the recorded reason

#### Scenario: The table cannot drift from the inventory
@e2e exclude Proven by `node scripts/inventory/generate-mappings-doc.mjs --check`, which `npm run test:inventory` runs; a hand edit to a file is not something a browser can observe.

- GIVEN `mappings.md` was edited by hand
- WHEN the drift check runs
- THEN it MUST fail and MUST report the first differing row

### Requirement: CSS Load Order
The nldesign app MUST load CSS files in the following order to ensure correct cascading.

#### Scenario: CSS files load in correct order
@e2e exclude covered by tests/vitest/nldesignDefaultsLayer.spec.js (the bundle declares the six stylesheets in order) and tests/Unit/Service/CssInjectionServiceTest.php::testStandardNldesignOrder, testCustomOverridesAlwaysLoadedLast (phpunit: the token set follows them and the saved overrides come last).
- GIVEN the nldesign app is enabled
- WHEN the page loads
- THEN the design system's stylesheets MUST be injected first, in the order `design-systems.json` declares: fonts, defaults, utrecht-bridge, theme, overrides, element-overrides
- AND the token set file `tokens/{org}` MUST follow them, and the admin's `custom-overrides` MUST come after the token set
- AND later files MUST be able to override values from earlier files (the token set's `--nldesign-*` values win over `defaults.css`)

### Requirement: A settable variable keeps Nextcloud's value until set
A settable Nextcloud variable MUST resolve to exactly the value Nextcloud declares for the active theme whenever no token set and no admin override provides its `--nldesign-*` token.

@e2e exclude Proven in a real Chrome by `tests/css/check-theme-scopes-cascade.mjs` (`npm run test:theme-scopes`), which loads Nextcloud's per-theme values from the inventory and thematiq's real stylesheets; no live instance is needed.

#### Scenario: Unset under the dark theme
- GIVEN the active token set does not declare `--nldesign-nc-color-text-selection`
- AND the user has chosen Nextcloud's dark theme
- WHEN a page renders
- THEN the computed `--color-text-selection` MUST equal the value Nextcloud's dark theme declares

#### Scenario: Unset under high contrast
- GIVEN no token set declares `--nldesign-nc-color-loading-light`
- AND the user has chosen the high-contrast theme
- WHEN a page renders
- THEN the computed `--color-loading-light` MUST equal Nextcloud's high-contrast value

#### Scenario: An instance with no new tokens renders as before
- GIVEN the active set and the admin overrides declare none of the newly settable tokens
- WHEN the computed value of every `theme` entry is compared before and after this change, in light and dark
- THEN every value MUST be identical

### Requirement: A set value reaches the page
When a token set or an admin override provides a settable variable's `--nldesign-*` token, the Nextcloud variable MUST take that value everywhere Nextcloud does not redeclare it in a deeper element. An admin override of a settable variable MUST be stored as its `--nldesign-*` token.

@e2e exclude Proven in a real Chrome by `tests/css/check-theme-scopes-cascade.mjs` (`npm run test:theme-scopes`), which loads Nextcloud's per-theme values from the inventory and thematiq's real stylesheets; no live instance is needed.

#### Scenario: A set gives the search highlight a colour
- GIVEN a token set declares `--nldesign-nc-color-mark: #ffe08a`
- WHEN a search result page renders
- THEN the background of a `<mark>` element MUST be `#ffe08a`

#### Scenario: A set gives a light value only
- GIVEN a token set declares `--nldesign-nc-color-warning-hover` in its light file only
- AND the user has chosen the dark theme
- WHEN a page renders
- THEN the computed `--color-warning-hover` MUST equal Nextcloud's dark value

#### Scenario: A size applies in both schemes
- GIVEN a token set declares `--nldesign-nc-header-height: 56px` in its light file only
- AND Nextcloud gives `--header-height` the same value in light and dark
- WHEN the user switches between light and dark
- THEN the computed `--header-height` MUST be `56px` in both

#### Scenario: A set gives a light and a dark value
- GIVEN a token set declares `--nldesign-nc-color-box-shadow` in its light file and in its dark variant file
- WHEN the user switches between light and dark
- THEN the computed `--color-box-shadow` MUST follow the set's value for each scheme

### Requirement: Structural variables are flagged advanced
The 13 structural variables MUST be settable and MUST carry an `advanced` flag in the token registry.

@e2e exclude Registry metadata; the warning the flag produces is specified and browser-tested in `token-editor-at-scale`.

#### Scenario: Header height is advanced
- GIVEN the token registry is read
- WHEN the entry for `--header-height` is inspected
- THEN it MUST be editable
- AND it MUST carry `advanced: true`

### Requirement: The Stock Set Is Resolved From The Instance
The `nextcloud` token set exists to reproduce the appearance of the running instance, and that
appearance changes with every Nextcloud release. Its `--nldesign-*` values MUST therefore be
resolved from the instance's own stock theme rather than read from a shipped snapshot, and
`css/tokens/nextcloud.css` MUST be kept as the fallback for when they cannot be.

The values MUST come from the same computation the server serves: the theming app's
`DefaultTheme::getCSSVariables()`, which is what produces `/apps/theming/theme/default.css`.
This is the instance's stock theme rather than Nextcloud's factory one — an admin who has set
a primary colour in core theming is wearing that colour, so that colour is what is reported.

The resolution MUST be the INSTANCE's and MUST NOT depend on who is asking. Nextcloud's own
`getColorPrimary()` returns the signed-in user's personal colour when they have set one, and
user theming is enabled by default — but a token set is instance-wide, is served to the
anonymous login page as well, and is cached under a key that has no user in it. A per-user
resolve would therefore let one account's personal colour reach every other page. The
admin-level colour MUST be used instead, and a theming app that no longer offers one MUST
fall back to the shipped file rather than resolve per user.

Resolution MUST produce literal values only. A `--nldesign-*` token MUST NOT be emitted as a
`var()` reference to a Nextcloud variable: `overrides.css` already declares the opposite
direction, so the reference would close a loop and CSS discards a custom property that depends
on itself.

The inversion of the mapping is many-to-one, and the choice of source MUST be deterministic:
where several variables read one token, the variable carrying the token's own name defines it,
and where none does, the candidates are taken in sorted order so the result does not depend on
the order declarations appear in `overrides.css`.

Every failure path MUST degrade to the shipped file. A stale stock theme is a cosmetic defect;
no stock theme at all is a blank page.

#### Scenario: The set follows the installed version
@e2e tests/e2e/spec-coverage/nextcloud-stock-set.spec.ts
- GIVEN an instance running a Nextcloud version whose stock values differ from `css/tokens/nextcloud.css`
- WHEN the `nextcloud` token set is applied
- THEN the `--nldesign-*` token values MUST be the ones the instance's own theme computes
- AND the shipped file MUST NOT be loaded for that set

#### Scenario: The set follows core theming
@e2e tests/e2e/spec-coverage/nextcloud-stock-set.spec.ts
- GIVEN an admin who has set a primary colour in Nextcloud's own theming settings
- WHEN the `nextcloud` token set is applied
- THEN the resolved tokens MUST carry that colour, because it is the colour the instance wears

#### Scenario: A token read by several variables takes the defining one
@e2e exclude Which variable a token is resolved from is server-side resolution, invisible in the emitted value alone: PHPUnit tests/Unit/Service/StockTokensServiceTest.php (testTakesTheValueOfTheVariableSharingTheTokenName, testPicksDeterministicallyWithoutANameMatch)
- GIVEN `--color-primary`, `--color-primary-element`, `--color-primary-light-text` and
  `--color-primary-element-light-text` all read `--nldesign-color-primary`
- WHEN the stock set is resolved
- THEN `--nldesign-color-primary` MUST take the value of `--color-primary`
- AND MUST NOT take a text colour from one of the other three

#### Scenario: A user's personal colour does not reach anyone else
@e2e exclude Server-side resolution and caching of the one shared block: PHPUnit tests/Unit/Service/StockTokensServiceTest.php (testTheBlockIsTheInstanceColourNotTheUsers, testAServedBlockComesFromTheCache)
- GIVEN user theming is enabled and a user has set a personal primary colour
- WHEN the `nextcloud` token set is resolved, whoever the request belongs to
- THEN the emitted tokens MUST carry the admin's colour, not that user's
- AND the block served to another user, and to the anonymous login page, MUST be the same one

#### Scenario: A value that cannot be frozen is dropped
@e2e exclude Needs a stock variable holding a gradient or color-mix(), which the instance's theme does not offer on demand: PHPUnit tests/Unit/Service/StockTokensServiceTest.php (testDropsCompositesItCannotResolve, testTheReferenceChainLimitAndTrimming)
- GIVEN a stock variable whose value is a gradient, a `color-mix()` or an unresolvable `var()` chain
- WHEN the stock set is resolved
- THEN no `--nldesign-*` token MUST be emitted for it, rather than one carrying a reference

#### Scenario: The theming app is absent or fails
@e2e exclude The GIVEN cannot be produced on a shared e2e instance without disabling the theming app for every other test; tests/Unit/Service/StockTokensFallbackTest.php (phpunit) proves both halves: the `nextcloud` set's token layer is the shipped file `tokens/nextcloud` when the theme class cannot be resolved and when reading the theme throws, and the failure reaches the logger with its exception.
- GIVEN an instance where the theming app is disabled, or where reading the theme throws
- WHEN the `nextcloud` token set is applied
- THEN `css/tokens/nextcloud.css` MUST be loaded instead
- AND the failure MUST be recorded in the log, because the fallback is otherwise silent

### Requirement: Selected text takes the brand colour in a readable, translucent form

The nldesign overrides MUST map `--color-primary-element` to the set's primary and MUST NOT set
`--color-background-selection`, so Nextcloud derives the selection and highlight colour from the
brand as a translucent tint that keeps the selected text readable.

#### Scenario: Selecting text under a dark brand
@e2e exclude Stylesheet contract; covered by PHPUnit (CapabilityRowsTest::testTheSelectionColourIsLeftToNextcloud)
- GIVEN the `rijkshuisstijl` set is active
- WHEN a user selects a paragraph
- THEN the selection MUST be a translucent tint of the set's primary
- AND the selected text MUST stay readable
