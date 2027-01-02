---
status: done
reviewed_date: 2026-02-28
enriched_date: 2026-03-20
---

# Token Sets Specification

## Purpose
Defines how the NL Design app discovers, validates, stores, and serves design token sets.

Token sets are organization-specific CSS files that override default Rijkshuisstijl design tokens, enabling Dutch government organizations to apply their own visual identity to Nextcloud. The system uses filesystem-based discovery combined with a JSON manifest for metadata, and supports multiple design systems via a `design_system` field that determines which CSS stack is loaded.

## Requirements

### Requirement: Filesystem-Based Discovery
The app MUST discover available token sets by scanning the `css/tokens/` directory for CSS files and merging metadata from `token-sets.json` for shipped sets and from the `custom_token_sets` appconfig manifest for uploaded sets (files matching `custom-*.css`).

#### Scenario: Token sets discovered from filesystem
@e2e exclude covered by tests/Unit/Service/TokenSetServiceMergeTest.php::testEveryCssFileBecomesASetWithTheFourFields (phpunit)
- GIVEN the nldesign app is installed
- AND the `css/tokens/` directory contains CSS files (e.g. `rijkshuisstijl.css`, `amsterdam.css`)
- WHEN `TokenSetService::getAvailableTokenSets()` is called
- THEN each `.css` file in `css/tokens/` MUST produce a token set entry
- AND each entry MUST have an `id` derived from the filename without extension (via `basename($file, '.css')`)
- AND each entry MUST have a `name`, `description`, and `design_system` field

#### Scenario: Metadata merged from manifest
@e2e exclude covered by tests/Unit/Service/TokenSetServiceMergeTest.php::testShippedManifestSuppliesTheMetadataAndTheDesignSystemDefault (phpunit)
- GIVEN `token-sets.json` exists and contains an entry with `id: "amsterdam"`
- AND `css/tokens/amsterdam.css` exists on the filesystem
- WHEN the available token sets are retrieved
- THEN the entry for `amsterdam` MUST use the `name` from the manifest ("Gemeente Amsterdam")
- AND the entry MUST use the `description` from the manifest
- AND the entry MUST use the `design_system` from the manifest (default: "nldesign")
- AND if the manifest entry has a `theming` object, it MUST be included in the response

#### Scenario: Custom set metadata merged from appconfig manifest
@e2e exclude covered by tests/Unit/Service/TokenSetServiceMergeTest.php::testCustomFileWithManifestCarriesMetadata (phpunit)
- GIVEN `css/tokens/custom-gemeente-voorbeeld.css` exists
- AND the `custom_token_sets` appconfig manifest contains an entry for `custom-gemeente-voorbeeld` with name "Gemeente Voorbeeld" and a `theming` object
- WHEN the available token sets are retrieved
- THEN the entry MUST use the name, description, and theming metadata from the appconfig manifest
- AND the entry MUST be marked as custom (`custom: true`) so the dropdown can label it

#### Scenario: CSS file exists without manifest entry
@e2e exclude covered by tests/Unit/Service/TokenSetServiceMergeTest.php::testCustomFileWithoutManifestUsesIdFallback and tests/Unit/Service/TokenSetServiceMergeTest.php::testAnUndescribedFileGetsTheGeneratedNameDescriptionAndDesignSystem (phpunit)
- GIVEN a file `css/tokens/custom-org.css` exists
- AND neither `token-sets.json` nor the `custom_token_sets` appconfig manifest contains an entry with `id: "custom-org"`
- WHEN the available token sets are retrieved
- THEN the entry MUST still be returned
- AND the `name` MUST be auto-generated from the id using `ucwords(str_replace('-', ' ', $id))` (e.g. "Custom Org")
- AND the `description` MUST default to "Design tokens for Custom Org"
- AND the `design_system` MUST default to "nldesign"

#### Scenario: Manifest entry exists without CSS file
@e2e exclude The GIVEN cannot be produced on an instance: every token-sets.json entry ships with its CSS file, and a custom manifest entry is removed together with its file (DELETE /settings/tokensets/custom/{id}). tests/Unit/Service/TokenSetServiceMergeTest.php::testManifestEntryWithoutFileIsDropped asserts a manifest entry without a file is dropped.
- GIVEN `token-sets.json` or the `custom_token_sets` appconfig manifest contains an entry with `id: "phantom-org"`
- AND `css/tokens/phantom-org.css` does NOT exist
- WHEN the available token sets are retrieved
- THEN the `phantom-org` entry MUST NOT appear in the results
- AND the filesystem MUST be the source of truth for available sets

#### Scenario: Shipped manifest wins on impossible id collision
@e2e exclude The GIVEN cannot be produced through the app: an uploaded id is always custom-* and no shipped id is. tests/Unit/Service/TokenSetServiceMergeTest.php::testShippedManifestWinsACollisionAndLogsIt asserts the shipped metadata wins and the collision is logged as a warning.
- GIVEN an entry with the same id exists in both `token-sets.json` and the `custom_token_sets` appconfig manifest (should be impossible given the `custom-` namespace, but defensively)
- WHEN the available token sets are retrieved
- THEN the shipped `token-sets.json` metadata MUST take precedence
- AND the collision MUST be logged at warning level

#### Scenario: Token sets sorted alphabetically
@e2e exclude covered by tests/Unit/Service/TokenSetServiceMergeTest.php::testAlphabeticalSortSpansBothGroups (phpunit)
- GIVEN multiple token sets are discovered, shipped and custom
- WHEN the list is returned
- THEN the token sets MUST be sorted alphabetically by `name` (case-insensitive via `strcasecmp`) across both groups

### Requirement: Token Set Manifest Structure

The `token-sets.json` manifest MUST follow a defined schema for each entry.

#### Scenario: Manifest entry with full metadata
@e2e exclude covered by tests/Unit/AppInfo/ShippedTokenSetsTest.php::testEveryManifestEntryHasItsFileAndItsFields (phpunit: every shipped entry has a kebab-case id with a CSS file, a name and a description, and no id is listed twice) and tests/Unit/AppInfo/ShippedSiblingSetsTest.php::testEveryDeclaredDesignSystemIsDefined (every declared design_system names an id in design-systems.json)

- GIVEN a manifest entry for an organization
- WHEN the entry is valid
- THEN it MUST have an `id` field (string, kebab-case identifier matching the CSS filename)
- AND it MUST have a `name` field (string, human-readable display name)
- AND it MUST have a `description` field (string)
- AND its `design_system` field (string), when present, MUST reference an id in `design-systems.json`;
  an entry without one is an `nldesign` set (see Metadata merged from manifest)
- AND it MAY have a `theming` object with optional keys: `primary_color` (hex),
  `background_color` (hex), `logo` (relative path), `background` (relative path), and
  `logo_dark` (relative path to a dark-surface logo variant within `img/logos/`)

#### Scenario: Dark logo metadata passed through
@e2e exclude covered by tests/Unit/Service/TokenSetServiceMergeTest.php::testTheDarkLogoPathPassesThroughAndIsOmittedWhenAbsent (phpunit)

- GIVEN a manifest entry whose `theming` object contains
  `logo_dark: "img/logos/rijkshuisstijl-dark.svg"`
- WHEN the token sets are retrieved via `GET /settings/tokensets`
- THEN the entry's `theming` object in the response MUST include the `logo_dark` key unchanged
- AND sets without `logo_dark` MUST simply omit the key (no null placeholder)

#### Scenario: Dark logo consumed by the generated dark variant
@e2e exclude read from the generated stylesheets, not the page; covered by tests/vitest/kvkNavigationAndHeadingTokens.spec.js::The generated dark variant of a set with a dark logo (vitest)

- GIVEN a token set with `theming.logo_dark` set and an existing dark logo file
- WHEN the set's dark variant is generated (see the `dark-mode` spec)
- THEN the generated `css/tokens/dark/<set>.css` MUST override `--nldesign-logo-url` with the
  dark logo path inside its dark-scoped blocks
- AND the light layer's `--nldesign-logo-url` MUST remain untouched

#### Scenario: Token set file may carry a hand-authored dark block
@e2e exclude The GIVEN cannot be produced on an instance: the only shipped file with a dark block is css/tokens/nextcloud.css, whose design system `none` gets no dark variant, and the upload validator refuses @media. tests/Unit/Service/DarkPaletteServiceTest.php::testGenerateForSetHandAuthoredOverrideWins and tests/Unit/Service/CssParserServiceTest.php::testDarkBlockPresent prove the block is read apart from the light layer and used as the override source.

- GIVEN a token set CSS file containing a top-level
  `@media (prefers-color-scheme: dark) { :root { … } }` block
- WHEN the file is loaded as Layer 3
- THEN the block's presence MUST NOT affect light rendering (Layer 3 light declarations still
  live on plain `:root`)
- AND the block MUST be recognised by dark-variant generation as the hand-authored override
  source (see the `dark-mode` spec's override requirement)

#### Scenario: Manifest is malformed JSON
@e2e exclude Needs a corrupt token-sets.json on the server, a file no route writes. tests/Unit/Service/TokenSetServiceMergeTest.php::testMalformedShippedManifestStillDiscoversFiles asserts discovery continues with id-derived names and the nldesign default.

- GIVEN `token-sets.json` contains invalid JSON
- WHEN `readManifest()` is called
- THEN it MUST return an empty array
- AND the system MUST still discover token sets from the filesystem (without metadata)
- AND the app MUST NOT throw an exception or display an error

#### Scenario: Manifest is missing
@e2e exclude Needs token-sets.json removed from the server, which no route does. Every test in tests/Unit/Service/TokenSetServiceMergeTest.php runs without a token-sets.json, and ::testCustomFileWithoutManifestUsesIdFallback asserts sets are still discovered with id-derived names.

- GIVEN `token-sets.json` does not exist
- WHEN `readManifest()` is called
- THEN it MUST return an empty array
- AND the system MUST still discover token sets with auto-generated names and default design_system

#### Scenario: Manifest file unreadable
@e2e exclude Needs a token-sets.json the PHP process cannot read, a filesystem state no route produces. tests/Unit/Service/TokenSetServiceMergeTest.php::testUnreadableShippedManifestStillDiscoversFiles.

- GIVEN `token-sets.json` exists but `file_get_contents()` returns `false`
- WHEN `readManifest()` is called
- THEN it MUST return an empty array
- AND the system MUST continue with auto-generated metadata

#### Scenario: Manifest indexed by id
@e2e exclude An entry without an id needs an edited token-sets.json on the server, a file no route writes; indexing by id itself is what every metadata test in tests/e2e/spec-coverage/token-sets.spec.ts reads. tests/Unit/Service/TokenSetServiceMergeTest.php::testShippedManifestIsIndexedByIdAndSkipsEntriesWithoutOne.

- GIVEN the manifest contains multiple entries
- WHEN `readManifest()` processes them
- THEN entries MUST be indexed by their `id` field
- AND entries without an `id` field MUST be skipped

### Requirement: Active Token Set Storage
The active token set MUST be stored in Nextcloud's `IConfig` and default to `nextcloud`.

#### Scenario: No token set configured (fresh install)
@e2e exclude The GIVEN is the app value never having been written. No route clears it (POST /settings/tokenset only writes a valid id), so an instance that has run this suite cannot be put back in that state. The read route that test covered is gone (#873); the active set is now queried through the public capability. tests/Unit/CapabilitiesTest.php::testDefaultConfigNoTokenSet asserts that with no `token_set` value the capability answers `nextcloud`.
- GIVEN no value has been set for `nldesign:token_set` in IConfig
- WHEN the active token set is queried
- THEN the default value MUST be `'nextcloud'` (stock Nextcloud theming)

#### Scenario: Token set persisted via API
- GIVEN an admin selects the `utrecht` token set
- WHEN `POST /settings/tokenset` is called with `tokenSet=utrecht`
- THEN `IConfig::setAppValue('nldesign', 'token_set', 'utrecht')` MUST be called
- AND the response MUST be JSON with `{"status": "ok", "tokenSet": "utrecht"}`

#### Scenario: Token set retrieved via API
- GIVEN the active token set is `amsterdam`
- WHEN the public capability is read (`GET /ocs/v2.php/cloud/capabilities`)
- THEN `nldesign.tokenSet.id` MUST be `"amsterdam"`
- AND there is no `GET /settings/tokenset` (removed for #664; see "No separate read route for the active token set")

#### Scenario: Token set read during boot
- GIVEN the active token set is stored as `amsterdam` in IConfig
- WHEN `Application::injectThemeCSS()` reads the config
- THEN `$config->getAppValue('nldesign', 'token_set', 'nextcloud')` MUST return `'amsterdam'`
- AND `tokens/amsterdam` MUST be loaded as Layer 3 in the CSS stack

### Requirement: Token Set Validation
The app MUST validate that a token set is valid (exists on filesystem, no path traversal) before accepting it as the active set.

#### Scenario: Valid token set selected
- GIVEN `css/tokens/utrecht.css` exists on the filesystem
- WHEN `setTokenSet("utrecht")` is called
- THEN `isValidTokenSet("utrecht")` MUST return `true`
- AND the token set MUST be stored in IConfig

#### Scenario: Invalid token set rejected
- GIVEN `css/tokens/nonexistent.css` does NOT exist
- WHEN `setTokenSet("nonexistent")` is called
- THEN `isValidTokenSet("nonexistent")` MUST return `false`
- AND the API MUST return HTTP 400 with `{"error": "Invalid token set"}`
- AND IConfig MUST NOT be updated

#### Scenario: Path traversal with forward slash prevented
@e2e exclude covered by tests/Unit/Service/TokenSetServiceValidityTest.php::testAnIdWithAForwardSlashIsRefusedWithoutLookingAtAnyFile (phpunit)
- GIVEN a malicious token set id containing `/` (e.g., "../../etc/passwd")
- WHEN `isValidTokenSet()` is called
- THEN `str_contains($tokenSetId, '/')` MUST return `true`
- AND the method MUST return `false` immediately without filesystem access

#### Scenario: Path traversal with dot-dot prevented
@e2e exclude covered by tests/Unit/Service/TokenSetServiceValidityTest.php::testAnIdWithTwoDotsIsRefusedWithoutLookingAtAnyFile (phpunit)
- GIVEN a malicious token set id containing `..` (e.g., "..%2F..%2Fetc%2Fpasswd")
- WHEN `isValidTokenSet()` is called
- THEN `str_contains($tokenSetId, '..')` MUST return `true`
- AND the method MUST return `false` immediately

#### Scenario: Validation checks actual file existence
@e2e exclude covered by tests/Unit/Service/TokenSetServiceValidityTest.php::testAPlainIdIsValidOnlyWhenItsStylesheetExists (phpunit)
- GIVEN the id passes path traversal checks
- WHEN `isValidTokenSet()` continues
- THEN it MUST construct the path `{appPath}/css/tokens/{tokenSetId}.css`
- AND it MUST verify the file exists via `file_exists()`

### Requirement: Token Set CSS Structure
Each token set CSS file MUST define organization-specific `--nldesign-*` variables on `:root`.

#### Scenario: Complete token set
@e2e exclude the stylesheets are read and compared, not rendered; vitest tests/vitest/completeTokenSet.spec.js::declares the primary colour itself, in the value the organisation uses and tests/vitest/completeTokenSet.spec.js::declares the text colour on the primary colour itself and tests/vitest/completeTokenSet.spec.js::sets no --nldesign-* variable that defaults.css does not define and tests/vitest/tokenSetCatalogue.spec.js::overrides the primary colour and the text on it, and may override any other nldesign token
- GIVEN a token set like `rijkshuisstijl.css`
- WHEN loaded after `defaults.css`
- THEN it MUST override `--nldesign-color-primary` with the organization's primary color
- AND it MUST override `--nldesign-color-primary-text` for accessible text on the primary color
- AND it MAY override any other `--nldesign-*` variable defined in `defaults.css`

#### Scenario: Incomplete token set (partial overrides)
- GIVEN a token set that only defines `--nldesign-color-primary` and `--nldesign-color-primary-text`
- WHEN loaded after `defaults.css`
- THEN all undefined tokens MUST fall back to the Rijkshuisstijl defaults from `defaults.css`
- AND the application MUST render correctly with the partial overrides
- AND no visual errors (missing colors, transparent elements) MUST occur

#### Scenario: Token set with logo
- GIVEN a token set defines `--nldesign-logo-url: url('../img/logos/amsterdam.svg')`
- WHEN the theme is rendered
- THEN the logo MUST be displayed in the header and login page via `background-image`
- AND the logo MUST be sized and positioned using `--nldesign-logo-width` and related variables

#### Scenario: Token set with lint/ribbon
@e2e exclude a stylesheet rule read through the token cascade, no page of its own; covered by tests/vitest/headerLintTokens.spec.js::takes the colour and size a set defines and ::is drawn by the ribbon rule from the three lint tokens (vitest)
- GIVEN a token set defines `--nldesign-color-logo-background`, `--nldesign-size-lint`, and `--nldesign-size-lint-height`
- WHEN the header renders
- THEN a colored ribbon MUST appear behind the logo area
- AND the ribbon dimensions MUST match the token values

#### Scenario: WCAG AA contrast in token sets
@e2e exclude An authoring rule on the shipped files, checked where they are built: tests/Unit/TokenSetContrastAuditTest.php::testDocumentedAaSetsMeetAa holds the documented sets to 4.5:1, and ::testSubAaSetsAreSurfacedNotSilentlyPassed records the known exceptions (noaberkracht at 4.01:1).
- GIVEN a token set defines `--nldesign-color-primary` and `--nldesign-color-primary-text`
- WHEN these colors are used together (e.g., on primary buttons)
- THEN the contrast ratio MUST be at least 4.5:1 for normal text
- AND token set authors MUST ensure their color combinations meet WCAG AA

### Requirement: The role layer's logo slots read the set's own logo
The shared role layer (`css/tokens/vng.css`) MUST declare the three public-site logo slots
`--conduction-logo-header-background-image`, `--conduction-logo-navbar-background-image` and
`--conduction-logo-footer-background-image` as references to the set's own logo:
`var(--nldesign-logo-url, none)` for the header and the navbar, and
`var(--nldesign-logo-inverse-url, var(--nldesign-logo-url, none))` for the footer, which stands on
a dark band and takes the light mark when the page names one (`css/public-bridge.css` reads the
same name), else the set's logo. The role layer itself MUST NOT declare `--nldesign-logo-inverse-url`:
the fill never copies an `--nldesign-*` name, so a value there would reach only the VNG set while
every filled set kept a reference to a name it does not declare. The role layer MUST NOT carry an organisation's mark as an inline `data:` image in
those slots: the partial fill (`scripts/lib/partial-role-fill.mjs`) copies them into every converted
set that does not declare them, and a converted set MUST NOT show another organisation's logo. A
shipped set MAY name its own mark in those slots, as a file or inline, so an inline payload in a
logo slot MUST be unique to the set that carries it. A set without `--nldesign-logo-url` resolves
the slots to `none`.

#### Scenario: A converted set's public site shows its own logo
@e2e exclude covered by tests/vitest/roleLayerLogoSlots.spec.js::is the set's own file when it names one (amsterdam), with is never an inline image another set also carries (vitest)
- GIVEN `amsterdam`, a converted set that names `--nldesign-logo-url: url('../../img/logos/amsterdam.svg')`
- WHEN its header logo slot is resolved
- THEN it MUST be the set's own logo file
- AND no logo slot of any shipped set MUST carry an inline image another set also carries

#### Scenario: A converted set without a logo shows none
@e2e exclude covered by tests/vitest/roleLayerLogoSlots.spec.js::is none when the set names no logo (kvk) (vitest)
- GIVEN `kvk`, a converted set that declares no `--nldesign-logo-url`
- WHEN its header, navbar and footer slots are resolved
- THEN each MUST be `none`

#### Scenario: The VNG set keeps its own mark
@e2e exclude covered by tests/vitest/roleLayerLogoSlots.spec.js::give the VNG set its own mark, and a page-named light mark on the footer (vitest)
- GIVEN the `vng` set
- WHEN its slots are resolved
- THEN the header, the navbar and the footer MUST be `img/logos/vng.svg`
- AND a page that names `--nldesign-logo-inverse-url` MUST get that light mark on the footer instead

#### Scenario: The partial fill carries references, not images
@e2e exclude Regeneration logic: tests/vitest/roleLayerLogoSlots.spec.js over partialRoleFill()
- GIVEN a converted set that declares none of the three slots
- WHEN the partial role-layer fill is computed
- THEN the three slots MUST be filled with the `var()` references above
- AND no filled logo slot MUST contain `data:`

### Requirement: Token Sets API Endpoints
The app MUST expose admin-only API endpoints for listing, getting, and setting token sets.

#### Scenario: List all available token sets
- GIVEN the admin is authenticated
- WHEN `GET /apps/nldesign/settings/tokensets` is called
- THEN the response MUST be JSON with `{"tokenSets": [...]}` containing all discovered token sets
- AND each token set object MUST have `id`, `name`, `description`, `design_system` fields
- AND token sets with theming metadata MUST include the `theming` object

#### Scenario: Get current token set
- GIVEN the admin is authenticated
- WHEN the public capability is read
- THEN `nldesign.tokenSet.id` MUST be the current set id, the same id the admin dropdown shows
- AND the default MUST be `"nextcloud"` if not configured

#### Scenario: Set active token set
- GIVEN the admin is authenticated
- AND the token set `denhaag` exists
- WHEN `POST /apps/nldesign/settings/tokenset` is called with `tokenSet=denhaag`
- THEN the response MUST be JSON with `{"status": "ok", "tokenSet": "denhaag"}`
- AND the active token set MUST be updated in IConfig

#### Scenario: Set invalid token set returns error
- GIVEN the admin is authenticated
- AND the token set `nonexistent` does NOT exist
- WHEN `POST /apps/nldesign/settings/tokenset` is called with `tokenSet=nonexistent`
- THEN the response MUST be HTTP 400 with `{"error": "Invalid token set"}`

#### Scenario: Non-admin access denied
- GIVEN a non-admin user is authenticated
- WHEN any `/settings/tokenset` or `/settings/tokensets` endpoint is called
- THEN the request MUST be rejected by the `@AuthorizedAdminSetting(settings=OCA\Thematiq\Settings\Admin)` annotation

### Requirement: Token Set Count and Coverage

The app MUST support at minimum the documented set of Dutch government organizations as token
sets, plus the `lasuite` set for European sovereign-workplace (MijnBureau/EDIC) bundles, and MAY
additionally ship the published Cunningham blue base as a `cunningham` set.

#### Scenario: All required token sets present
@e2e exclude read from the token files, not the page; covered by tests/vitest/tokenSetCatalogue.spec.js::contains the core sets and at least 40 token files (vitest)

- GIVEN the nldesign app is installed
- WHEN the `css/tokens/` directory is scanned
- THEN it MUST contain CSS files for at least: rijkshuisstijl, amsterdam, utrecht, rotterdam,
  denhaag, nextcloud, lasuite
- AND the total number MUST be at least 40

#### Scenario: Token set count matches manifest
@e2e exclude read from the token files, not the page; covered by tests/vitest/tokenSetCatalogue.spec.js::gives every manifest entry a CSS file (vitest)

- GIVEN the `token-sets.json` manifest lists N entries
- WHEN the `css/tokens/` directory is scanned
- THEN each manifest entry MUST have a corresponding CSS file
- AND conversely, each CSS file SHOULD have a corresponding manifest entry (files without
  manifest entries receive auto-generated names)

#### Scenario: Token sets include major Dutch municipalities
@e2e exclude read from the token files, not the page; covered by tests/vitest/tokenSetCatalogue.spec.js::includes the major Dutch municipalities and the government organisations (vitest)

- GIVEN the available token sets
- THEN they MUST include: amsterdam, rotterdam, denhaag, utrecht, groningen, nijmegen, leiden,
  tilburg, zwolle, haarlem
- AND they MUST include government organizations: rijkshuisstijl, duo, vng

#### Scenario: La Suite set manifest entry
@e2e exclude covered by tests/Unit/AppInfo/ShippedSiblingSetsTest.php::testTheLaSuiteEntryPinsTheVioletAndHasNoLogo (phpunit: design_system lasuite, primary #4844AD, background #FFFFFF, and no logo on the entry or in its theming)

- GIVEN the `token-sets.json` manifest
- WHEN the `lasuite` entry is read
- THEN it MUST declare `design_system: "lasuite"`
- AND its `theming` object MUST contain `primary_color: "#4844AD"` (the deployed violet brand) and
  `background_color: "#FFFFFF"`
- AND it MUST NOT contain a `logo` key (no La Suite/state logos are bundled — the logo slot
  stays empty for trademark reasons)

#### Scenario: La Suite token set file is a standard Layer-3 set
@e2e exclude covered in part by tests/Unit/AppInfo/ShippedSiblingSetsTest.php::testTheLaSuiteFileDeclaresOnlyNldesignPropertiesOnRoot (phpunit: the file has only the :root selector and only --nldesign-* properties); that undefined tokens fall through to the bridge defaults is not asserted

- GIVEN `css/tokens/lasuite.css`
- WHEN it is loaded after the lasuite design system bundle
- THEN it MUST declare only `--nldesign-*` custom properties on `:root` (REQ-TSET-005 rules
  apply unchanged)
- AND undefined tokens MUST fall through to the lasuite bridge/defaults values

#### Scenario: Cunningham blue-base set manifest entry (optional sibling)
@e2e exclude covered in part by tests/Unit/AppInfo/ShippedSiblingSetsTest.php::testTheCunninghamEntryPinsTheBlueBaseAndHasNoLogo (phpunit: design_system cunningham, primary #1A509F, background #E1E2E5, no logo) and ::testTheCunninghamFileIsALayerThreeSetMatchingItsManifest (the file exists as a :root --nldesign-* set whose background-dark is #E1E2E5); that it reuses the shared defaults.css and that omitting it changes nothing for lasuite are not asserted

- GIVEN the app ships the optional `cunningham` sibling set
- WHEN the `cunningham` entry in `token-sets.json` is read
- THEN it MUST declare `design_system: "cunningham"`
- AND its `theming` object MUST contain `primary_color: "#1A509F"` (brand-650 of the published
  Cunningham blue base — the same scale step the shared bridge/element-overrides derive
  `--color-primary` from for lasuite's violet `#4844AD`, so the swatch matches what actually
  renders) and `background_color: "#E1E2E5"` (the set's own `--nldesign-color-background-dark`,
  so Nextcloud's core theming matches the background the stylesheet paints)
- AND it MUST NOT contain a `logo` key
- AND `css/tokens/cunningham.css` MUST exist as a standard Layer-3 `--nldesign-*` set pinning the blue
  identity, reusing the shared generated `defaults.css` via its design system bundle
- AND shipping or omitting this set MUST NOT change any `lasuite` behaviour

### Requirement: Design System Association
Each token set MUST be associated with a design system that determines which CSS layers are loaded.

#### Scenario: Token set with nldesign design system
- GIVEN a token set has `design_system: "nldesign"` in the manifest
- WHEN the token set is activated
- THEN the full nldesign CSS stack (7 layers) MUST be loaded from `design-systems.json`
- AND the token set CSS MUST be loaded after the design system stylesheets

#### Scenario: Token set with "none" design system (stock Nextcloud)
- GIVEN the "nextcloud" token set has `design_system: "none"` in the manifest
- WHEN the token set is activated
- THEN no design system stylesheets MUST be loaded
- AND the token set CSS MUST NOT be loaded (the `designSystemId !== 'none'` check prevents it)
- AND Nextcloud's default theming MUST remain active

#### Scenario: Default design system for token sets without manifest entry
- GIVEN a CSS file exists in `css/tokens/` without a manifest entry
- WHEN the token set is discovered
- THEN `design_system` MUST default to `"nldesign"`
- AND the full nldesign CSS stack MUST be loaded when this set is activated

### Requirement: Token Set Preview
The app MUST provide an endpoint for previewing the resolved CSS values of a token set without applying it.

#### Scenario: Valid token set preview
- GIVEN the admin is authenticated
- AND the token set "amsterdam" exists
- WHEN `GET /apps/nldesign/settings/tokenset-preview/amsterdam` is called
- THEN the response MUST be JSON with `{"tokenSetId": "amsterdam", "resolved": {...}}`
- AND `resolved` MUST contain the CSS variable values that would result from applying this token set

#### Scenario: Invalid token set preview returns 404
- GIVEN the admin is authenticated
- AND the token set "nonexistent" does NOT exist
- WHEN `GET /apps/nldesign/settings/tokenset-preview/nonexistent` is called
- THEN the response MUST be HTTP 404 with `{"error": "Token set not found"}`

#### Scenario: Preview used by apply dialog
- GIVEN the admin selects a new token set in the dropdown
- WHEN the JavaScript prepares the apply dialog
- THEN it MUST call the preview endpoint to get resolved values
- AND it MUST compare these against the current custom overrides
- AND it MUST display the differences for the admin to review

### Requirement: Token Set Service Architecture
The `TokenSetService` MUST be a clean service class with `IAppManager` as its only dependency.

#### Scenario: Constructor dependency
@e2e exclude Constructor wiring with no HTTP surface. tests/Unit/Service/TokenSetServiceMergeTest.php::setUp builds the service from an injected IAppManager double whose getAppPath() is the only source of the paths it reads. The service now takes five more collaborators than this scenario lists.
- GIVEN `TokenSetService` is constructed
- THEN it MUST receive `IAppManager` via constructor injection
- AND it MUST use `IAppManager::getAppPath('nldesign')` to resolve filesystem paths

#### Scenario: Private helper methods
@e2e exclude Method visibility in lib/Service/TokenSetService.php: a source-structure fact with no runtime surface.
- GIVEN the service has internal methods
- THEN `getAppPath()` MUST be private and return the absolute app directory
- AND `readManifest()` MUST be private and handle all file-reading errors gracefully
- AND `formatName()` MUST be private and convert kebab-case ids to display names

#### Scenario: Service used in multiple locations
@e2e exclude Where the service is constructed is DI wiring with no runtime surface. lib/Settings/Admin.php and lib/Controller/SettingsController.php both receive it by injection now; the `new TokenSetService(...)` calls this scenario describes are gone.
- GIVEN the `TokenSetService` is needed by both `Admin::getForm()` and `SettingsController`
- WHEN it is instantiated
- THEN `Admin::getForm()` creates a new instance via `new TokenSetService(appManager: $appManager)`
- AND `SettingsController::setTokenSet()` also creates a new instance
- AND the `SettingsController` also receives an injected instance via constructor for `getAvailableTokenSets()`

### Requirement: Route Configuration
Token set management endpoints MUST be registered in the route configuration.

#### Scenario: List token sets route
@e2e exclude a routes file read; PHPUnit tests/Unit/AppInfo/ShippedTokenSetsTest.php::testTheTokenSetRoutesAreMapped asserts GET /settings/tokensets is settings#getAvailableTokenSets
- GIVEN the routes configuration in `appinfo/routes.php`
- THEN `GET /settings/tokensets` MUST be mapped to `settings#getAvailableTokenSets`

#### Scenario: No separate read route for the active token set
@e2e exclude a routes file read; PHPUnit tests/Unit/AppInfo/NoTokenSetReadRouteTest.php::testOnlyThePostIsRegistered asserts only the POST is registered on /settings/tokenset
- GIVEN the routes configuration
- THEN `GET /settings/tokenset` MUST NOT be registered: the admin page reads the active set from initial state, and scripts read it from the public capability (`nldesign.tokenSet.id`)

#### Scenario: Set active token set route
@e2e exclude a routes file read; PHPUnit tests/Unit/AppInfo/ShippedTokenSetsTest.php::testTheTokenSetRoutesAreMapped asserts POST /settings/tokenset is settings#setTokenSet
- GIVEN the routes configuration
- THEN `POST /settings/tokenset` MUST be mapped to `settings#setTokenSet`

#### Scenario: Token set preview route
@e2e exclude a routes file read; PHPUnit tests/Unit/AppInfo/ShippedTokenSetsTest.php::testTheTokenSetRoutesAreMapped asserts GET /settings/tokenset-preview/{tokenSetId} is settings#getTokenSetPreview
- GIVEN the routes configuration
- THEN `GET /settings/tokenset-preview/{tokenSetId}` MUST be mapped to `settings#getTokenSetPreview`

### Requirement: Only Fully Functional Brands Are Selectable
The admin dropdown MUST offer every shipped token set that is both NAMED in `token-sets.json` and not reported incomplete by `TokenSetVocabularyAuditService`, plus every admin-imported `custom-*` set. Both conditions MUST be measured at read time rather than held in a hand-written list, so the picker cannot go stale: a set that stops passing the audit stops being offered with no code change, and a set that starts passing is offered with no code change either.

A shipped token file with no `token-sets.json` entry MUST NOT be offered. Discovery is filesystem-based, so the shared role layer `css/tokens/conduction.css` is found like any other file, but it has no name, description or theming of its own and is an input to `scripts/generate-brand-set.mjs`, not a theme.

The number of `--utrecht-*` component tokens a set declares MUST NOT affect selectability. A set that declares none of them adopts the NL Design System's component geometry and type scale while still branding the component colours from its own semantic layer, which is a working theme rather than a broken one.

Narrowing a picker MUST NOT be able to change what an instance is doing, so three ids survive both conditions.

#### Scenario: Every named shipped set the audit passes is offered
@e2e exclude the whole catalogue is read from disk by the service; PHPUnit tests/Unit/Service/TokenSetServiceSelectableTest.php::testEveryNamedShippedSetTheAuditPassesIsOfferedOnTheRealCatalogue asserts the real catalogue offers every named set the audit passes

- GIVEN an instance running the stock set
- AND `tests/Unit/fixtures/token-set-vocabulary-allowlist.json` reports no incomplete set
- WHEN the admin panel builds its dropdown
- THEN the dropdown MUST contain every id in `token-sets.json`
- AND it MUST NOT contain a shipped token file that has no `token-sets.json` entry
- AND the full catalogue MUST remain unchanged: discovery, the public catalogue and the preview endpoint still answer for every shipped file

#### Scenario: A vocabulary-incomplete set is not offered
@e2e exclude The GIVEN cannot be produced on an instance: every shipped set passes the vocabulary audit and an upload is never vocabulary-audited, so there is no incomplete set to select. tests/Unit/Service/TokenSetServiceSelectableTest.php::testStockInstanceOffersEveryNamedCompleteSet lays down a named nldesign set declaring only a primary and asserts it is absent from the picker and present in the catalogue.
- GIVEN a named shipped set whose file declares none of the required semantic vocabulary
- WHEN the dropdown is built
- THEN that set MUST NOT be offered
- BECAUSE it renders as the `defaults.css` brand rather than its own, and an admin cannot tell that from a dropdown

#### Scenario: A set that declares no component tokens is still offered
- GIVEN a named shipped set that declares none of the `--utrecht-*` names `css/systems/nldesign/utrecht-bridge.css` reads
- WHEN the dropdown is built
- THEN that set MUST be offered
- BECAUSE the bridge resolves 42 of its 84 declarations from `--nldesign-*` tokens the set declares, 38 from non-colour literals and 3 from a colour literal, so the set's own brand colours reach its components

#### Scenario: The active set is always selectable
@e2e exclude the dropdown is built by a policy class; PHPUnit tests/Unit/Service/TokenSetSelectionPolicyTest.php::testTheThreeSurvivorsOutrankBothConditions asserts the active set survives both conditions

- GIVEN the instance is running a set the two conditions would otherwise drop
- WHEN the dropdown is built
- THEN that set MUST still be offered
- BECAUSE dropping it would render the panel with no option selected, and the first save would silently re-theme the instance to whatever happened to come first

#### Scenario: A set a group mapping points at is always selectable
@e2e exclude the dropdown is built by a policy class; PHPUnit tests/Unit/Service/TokenSetSelectionPolicyTest.php::testTheThreeSurvivorsOutrankBothConditions asserts a mapped set survives both conditions
- GIVEN a per-group mapping assigns a token set to a group
- WHEN the dropdown is built
- THEN that set MUST still be offered
- BECAUSE the group picker is fed from this same list, and a group's theme would disappear from the UI while still being applied

#### Scenario: An imported set is always selectable
@e2e exclude the dropdown is built by a policy class; PHPUnit tests/Unit/Service/TokenSetSelectionPolicyTest.php::testTheThreeSurvivorsOutrankBothConditions asserts a custom-* import survives both conditions
- GIVEN an admin has imported a `custom-*` set
- WHEN the dropdown is built
- THEN that set MUST be offered unconditionally
- BECAUSE the importer tells the admin their upload was added and selectable

#### Scenario: The picker cannot be narrowed again without failing
@e2e exclude A rule about the implementation of getSelectableTokenSets(), asserted against the real css/tokens/ and token-sets.json by tests/Unit/Service/TokenSetServiceSelectableTest.php::testEveryNamedShippedSetTheAuditPassesIsOfferedOnTheRealCatalogue, which names every set a narrowing withheld. A browser cannot see the difference between a deliberate narrowing and a correct one.
- GIVEN a change that withholds a named shipped set the audit passes
- WHEN the test suite runs
- THEN it MUST fail
- AND the failure MUST name the sets that were withheld

### Requirement: Shipped Token Set Vocabulary Completeness
Every shipped `css/tokens/{id}.css` file whose `design_system` reads the `--nldesign-*` vocabulary
MUST declare the required semantic tokens itself, MUST NOT declare `--nldesign-*` names no stylesheet
in the app declares a default for or reads, and MUST agree with `token-sets.json` about its own
primary colour. A set that fails any of the three MUST be reported by the audit and MUST either be
fixed or be recorded in the known-incomplete allow-list.

The required semantic tokens are exactly:

```
--nldesign-color-primary            --nldesign-color-text            --nldesign-color-error
--nldesign-color-primary-text       --nldesign-color-text-muted      --nldesign-color-error-rgb
--nldesign-color-primary-hover      --nldesign-color-border          --nldesign-color-warning
--nldesign-color-primary-light      --nldesign-color-border-dark     --nldesign-color-warning-rgb
--nldesign-color-primary-light-hover --nldesign-color-link           --nldesign-color-success
--nldesign-color-header-background  --nldesign-color-link-hover      --nldesign-color-success-rgb
--nldesign-color-header-text                                         --nldesign-color-info
--nldesign-color-nav-background                                      --nldesign-color-info-rgb
--nldesign-font-family              --nldesign-border-radius
--nldesign-border-radius-small      --nldesign-border-radius-large
```

#### Scenario: A set that declares the full required vocabulary is complete
- GIVEN `css/tokens/amsterdam.css` declares all 26 required semantic tokens
- AND every `--nldesign-*` name it declares is declared or read by some CSS layer under `css/`
- AND its `--nldesign-color-primary` normalises to the same hex as `token-sets.json`'s
  `theming.primary_color` for `amsterdam`
- WHEN `TokenSetVocabularyAuditService::auditSet()` is called for `amsterdam`
- THEN `missingRequired` MUST be empty
- AND `foreignNldesignNames` MUST be empty
- AND `primaryMismatch` MUST be false
- AND `complete` MUST be true

#### Scenario: Missing required tokens are evaluated against the set file alone
@e2e exclude The GIVEN cannot be produced on an instance: only shipped sets are audited, and every shipped set declares the full vocabulary since thematiq#1006 (the allow-list is empty). tests/Unit/TokenSetVocabularyTest.php::testAuditDistinguishesCompleteFromIncompleteSets audits a probe nldesign set that declares only a primary next to the real defaults.css and asserts it is incomplete and misses `--nldesign-color-text`.
- GIVEN `css/tokens/zwolle.css` declares none of the required semantic tokens
- AND `css/systems/nldesign/defaults.css` declares Rijkshuisstijl values for all of them
- WHEN the set is audited
- THEN the audit MUST NOT layer `defaults.css` under the set
- AND `missingRequired` MUST list all 26 required tokens
- AND `complete` MUST be false
- AND the reason MUST be reported as "the set renders as the defaults.css brand, not its own"

#### Scenario: `--nldesign-*` names nothing reads are reported as foreign
@e2e exclude The GIVEN cannot be produced on an instance: every shipped set is complete since thematiq#1006 and only shipped sets are audited. tests/Unit/Service/TokenSetVocabularyNldesignPathTest.php::testANldesignNameNoLayerReadsIsForeign audits an nldesign set declaring `--nldesign-color-blue-40` and asserts it is the one foreign name and the set is incomplete.
- GIVEN a shipped set declares `--nldesign-color-blue-40` (a raw upstream palette step)
- AND no `.css` file under `css/` outside `css/tokens/` declares or reads that name
- WHEN the set is audited
- THEN `foreignNldesignNames` MUST contain `--nldesign-color-blue-40`
- AND `complete` MUST be false
- AND a raw palette step MUST instead be declared under the brand prefix (e.g.
  `--zwolle-color-blue-40`), where it cannot masquerade as app vocabulary

#### Scenario: The accepted vocabulary is every name any non-token-set CSS layer declares or reads
@e2e exclude The GIVEN cannot be produced on an instance: every shipped set is complete since thematiq#1006 and only shipped sets are audited. tests/Unit/Service/TokenSetVocabularyNldesignPathTest.php::testTheVocabularyIsEveryNonTokenLayerAndNeverTheRuntimeFiles asserts a name only one layer reads is vocabulary, and names only in css/tokens/ (dark included), custom-overrides.css or custom-css.css are not.
- GIVEN `css/systems/nldesign/theme.css` reads `--nldesign-logo-url`
- AND neither `defaults.css` nor `utrecht-bridge.css` mentions that name
- WHEN a set declaring `--nldesign-logo-url` is audited
- THEN the name MUST NOT be reported as foreign
- AND the vocabulary scan MUST exclude `css/tokens/` (the audited input)
- AND the vocabulary scan MUST exclude the runtime-generated `custom-overrides.css` and
  `custom-css.css`, so a value an admin typed into the theme editor can never widen the vocabulary

#### Scenario: Token names are matched case-sensitively but not case-restrictively
@e2e exclude The GIVEN cannot be produced on an instance: every shipped set is complete since thematiq#1006 and only shipped sets are audited. tests/Unit/Service/TokenSetVocabularyNldesignPathTest.php::testACamelCaseNameIsRecognisedKeptAsWrittenAndReported audits `--nldesign-tokenSetOrder-0`: parsed as written, foreign while nothing reads it, vocabulary once a layer reads it.
- GIVEN `css/tokens/nijmegen.css` declares `--nldesign-tokenSetOrder-0` (an upstream generator
  artefact with a camelCase segment)
- WHEN the set is audited
- THEN the name MUST be recognised as a declaration
- AND it MUST be reported in `foreignNldesignNames`, because no layer reads it
- AND the vocabulary scan and the declaration parse MUST use the same character class, so the two
  can never disagree about whether such a name exists

#### Scenario: A primary colour that disagrees with the manifest is a mismatch
@e2e exclude The GIVEN cannot be produced on an instance: every shipped set is complete since thematiq#1006 and only shipped sets are audited. tests/Unit/Service/TokenSetVocabularyNldesignPathTest.php::testAPrimaryThatDisagreesWithTheManifestIsAMismatchComparedNormalised asserts `#000000` against `#333` is a mismatch with both values normalised, and `#ABC` against `#aabbcc` is not.
- GIVEN `css/tokens/xxllnc.css` declares `--nldesign-color-primary: #000000`
- AND `token-sets.json`'s entry for `xxllnc` declares `theming.primary_color: "#333333"`
- WHEN the set is audited
- THEN `primaryMismatch` MUST be true
- AND `declaredPrimary` MUST be the normalised manifest value and `cssPrimary` the normalised CSS value
- AND comparison MUST normalise case and expand 3-digit hex to 6-digit before comparing

#### Scenario: An absent or non-literal primary is not double-reported as a mismatch
@e2e exclude The GIVEN cannot be produced on an instance: every shipped set declares a literal `--nldesign-color-primary` since thematiq#1006 (the allow-list is empty). tests/Unit/Service/TokenSetVocabularyAuditServiceTest.php::testCommentedOutDeclarationsNeverCount audits an nldesign set without a primary and asserts it is reported once, in `missingRequired`, with `primaryMismatch` false.
- GIVEN a set does not declare `--nldesign-color-primary` at all, or declares a non-hex value
- WHEN the set is audited
- THEN the defect MUST be reported once, in `missingRequired`
- AND `primaryMismatch` MUST be false
- AND a manifest entry with no `theming.primary_color` MUST NOT produce a mismatch either

#### Scenario: A set whose design system reads no `--nldesign-*` name is not auditable
@e2e exclude an audit result, not a page: covered by tests/Unit/Service/TokenSetVocabularyAuditServiceTest.php::testASetOnTheStockDesignSystemIsNotAuditableAndNeverFails (phpunit: a `design_system: none` set is not auditable, has empty missingRequired and foreignNldesignNames, and is complete)
- GIVEN a set whose `design_system` is `none` (stock Nextcloud, no stylesheet)
- WHEN the set is audited
- THEN `auditable` MUST be false
- AND `missingRequired` and `foreignNldesignNames` MUST be empty
- AND `complete` MUST be true, so the set is never counted as failing
- AND a system whose stylesheets read a vocabulary of their own (`summer-breeze`, whose stylesheets
  reference no `--nldesign-*` name) MUST instead be audited against that vocabulary, see
  "A design system with its own vocabulary is audited against it"
- AND a system that DOES read the vocabulary through a bridge layer (`high-contrast`, `lasuite`,
  `cunningham`) MUST be audited like any `nldesign` set

#### Scenario: Commented-out declarations never count
@e2e exclude No shipped set contains a commented-out declaration and an upload is never vocabulary-audited, so the GIVEN cannot be produced on an instance. tests/Unit/Service/TokenSetVocabularyAuditServiceTest.php::testCommentedOutDeclarationsNeverCount.
- GIVEN a set contains `/* --nldesign-color-primary: red; */`
- WHEN the set is audited
- THEN the token MUST still be reported in `missingRequired`
- AND CSS comments MUST be stripped before declaration parsing

#### Scenario: The audit gate fails for an unlisted incomplete set
@e2e exclude Describes the PHPUnit gate itself: tests/Unit/TokenSetVocabularyTest.php::testEveryShippedSetIsCompleteOrAllowListed.
- GIVEN `tests/Unit/fixtures/token-set-vocabulary-allowlist.json` lists the known-incomplete set ids
- WHEN `tests/Unit/TokenSetVocabularyTest.php` runs
- THEN a set that is auditable, incomplete, and NOT listed MUST fail the test
- AND the failure message MUST name the set and every missing, foreign and mismatched token

#### Scenario: The allow-list can only shrink
@e2e exclude Describes the PHPUnit gate itself: tests/Unit/TokenSetVocabularyTest.php::testAllowlistHasNoStaleEntries.
- GIVEN an allow-listed set has since been regenerated and now passes all three rules
- WHEN the audit gate runs
- THEN the test MUST fail until that id is deleted from the allow-list
- AND the allow-list MUST be empty once every shipped set is complete

#### Scenario: The audit is runnable without a PHP runtime
@e2e exclude A Node CLI (`npm run audit:token-sets`), not a browser surface. tests/Unit/TokenSetVocabularyTest.php::testNodeMirrorRequiresTheSameTokens asserts its required-token list equals the PHP constant.
- GIVEN a token-set author has no `vendor/` directory and no PHP CLI
- WHEN they run `npm run audit:token-sets`
- THEN a table MUST be printed with one row per shipped set: id, design system, missing count,
  foreign count, primary verdict, and overall verdict
- AND the same allow-list fixture the PHPUnit gate reads MUST be used, so the two can never disagree
  about what is known-broken
- AND `--verbose` MUST list every offending token name
- AND `--check` MUST exit non-zero on an unlisted failure or a stale allow-list entry
- AND the required-token list used by the CLI MUST be asserted equal to the PHP service's constant by
  a test, because the two are duplicated with no build step between them

### Requirement: A design system with its own vocabulary is audited against it
A design system whose stylesheets read a token vocabulary of their own instead of `--nldesign-*`
MUST be listed in `TokenSetVocabularyAuditService::OWN_VOCABULARIES` with its prefix and its primary
token, and every shipped set of that system MUST be audited against that vocabulary with the same
three rules. Nothing sits under such a set, so every name its stylesheets read is required.
`summer-breeze` (prefix `--summer-`, primary `--summer-color-primary`) is the shipped example
(thematiq#1022).

#### Scenario: Every name the Summer Breeze stylesheets read is declared by its token file
@e2e exclude a static walk of the shipped stylesheets with no page; tests/Unit/TokenSetVocabularyTest.php::testSummerBreezeIsCompleteForItsOwnVocabulary, and the rendered result is covered by tests/e2e/spec-coverage/summer-breeze.spec.ts.
- GIVEN `css/systems/summer-breeze/theme.css` and `element-overrides.css` read `--summer-*` names
  through `var()`
- WHEN `css/tokens/summer-breeze.css` is audited
- THEN `auditable` MUST be true
- AND every `--summer-*` name a non-token CSS layer reads, and no such layer declares, MUST be
  declared by the set file, or be listed in `missingRequired`
- AND CSS comments MUST be stripped before both the read scan and the declaration parse

#### Scenario: A Summer Breeze token nothing reads is reported
@e2e exclude a static walk of the shipped stylesheets with no page; tests/Unit/Service/TokenSetVocabularyAuditServiceTest.php::testOwnVocabularySystemIsAuditedAgainstItsOwnNames.
- GIVEN the set file declares `--summer-gradient-nav`
- AND no non-token CSS layer declares or reads that name
- WHEN the set is audited
- THEN `foreignNldesignNames` MUST contain `--summer-gradient-nav` (the key keeps its name so the admin
  UI reads one warning shape for every design system)
- AND `complete` MUST be false

#### Scenario: The Summer Breeze primary agrees with the manifest
@e2e exclude a comparison of two shipped files; tests/Unit/TokenSetVocabularyTest.php::testSummerBreezeIsCompleteForItsOwnVocabulary.
- GIVEN `css/tokens/summer-breeze.css` declares `--summer-color-primary: #21468b`
- WHEN the set is audited
- THEN `token-sets.json`'s `theming.primary_color` for `summer-breeze` MUST normalise to the same hex,
  or `primaryMismatch` MUST be true

#### Scenario: The Node mirror audits the same own vocabularies
@e2e exclude A Node CLI, not a browser surface; tests/Unit/TokenSetVocabularyTest.php::testNodeMirrorKnowsTheSameOwnVocabularies.
- GIVEN `scripts/audit-token-sets.mjs` declares `OWN_VOCABULARIES`
- WHEN `npm run audit:token-sets` runs
- THEN a `summer-breeze` row MUST be audited with the same three rules
- AND the object MUST be asserted equal to the PHP constant by a test

#### Scenario: A complete Summer Breeze set raises no incomplete warning in the admin dropdown
- GIVEN the admin opens the theming settings page
- WHEN the `summer-breeze` entry of the token-set dropdown is read
- THEN it MUST carry no `kind: 'incomplete'` warning

### Requirement: Incomplete Sets Are Surfaced In The Admin Dropdown
An incomplete shipped set MUST be labelled as such in the admin settings UI, at the point of
selection, with the specific findings available to the admin. The finding MUST travel on the existing
`warnings` channel `TokenSetService::applyWarnings()` already uses for WCAG contrast, and MUST be
distinguishable from a contrast warning without inspecting its other fields.

#### Scenario: Selecting an incomplete set shows the "Incomplete set" badge
@e2e exclude The GIVEN cannot be produced on an instance: every shipped set is complete since thematiq#1006 and only shipped sets are audited. tests/vitest/admin-incomplete-set.spec.js 'shows the badge with its findings for an incomplete set and hides it for a complete one' drives js/admin.js with the warning the audit emits.
- GIVEN the admin opens the nldesign settings page
- WHEN they select a token set whose audit reports it incomplete
- THEN a badge reading "Incomplete set" MUST appear next to the design-system badge
- AND its tooltip MUST list the missing required tokens, the foreign `--nldesign-*` names, and the
  primary-colour disagreement, whichever apply
- AND the badge MUST be hidden entirely for a complete set

#### Scenario: The apply dialog explains the fallback
@e2e exclude The GIVEN cannot be produced on an instance: every shipped set is complete since thematiq#1006 and only shipped sets are audited. tests/vitest/admin-incomplete-set.spec.js 'explains the fallback in its own banner, apart from the contrast banner, and still applies' drives js/admin.js through the apply dialog to the POST.
- GIVEN the admin selects an incomplete set and the apply dialog opens
- WHEN the dialog renders its warnings
- THEN a non-blocking banner MUST state that the missing tokens fall back to the Rijkshuisstijl
  defaults instead of this brand
- AND the banner MUST be separate from the WCAG contrast banner
- AND applying the set MUST NOT be blocked

#### Scenario: The vocabulary finding is distinguishable from a contrast finding
@e2e exclude The GIVEN cannot be produced on an instance: every shipped set is complete since thematiq#1006 and only shipped sets are audited. tests/Unit/Service/TokenSetVocabularyNldesignPathTest.php::testTheVocabularyFindingHasItsOwnKindAndShape asserts the exact keys warningsFor() emits and that a ContrastService finding has no kind; tests/vitest/admin-incomplete-set.spec.js holds the contrast banner leaving the vocabulary entry out.
- GIVEN a set has both a contrast warning and a vocabulary warning
- WHEN the `warnings` array reaches the admin JS
- THEN the vocabulary entry MUST carry `kind: 'incomplete'` with `missing[]`, `foreign[]`,
  `primaryMismatch`, `declaredPrimary` and `cssPrimary`
- AND contrast entries MUST keep their existing shape with no `kind` field
- AND the contrast banner MUST exclude the vocabulary entry rather than rendering it as a
  contrast pair

#### Scenario: The custom-set list badge has three states, ranked
- GIVEN the custom token set list is rendered from the uploaded-sets endpoint
- WHEN a listed set carries a warning with `kind: 'incomplete'`
- THEN its badge MUST read "Incomplete set", taking priority over "Contrast warning", because a set
  that never declares the vocabulary is broken in a way no contrast ratio can reveal
- AND a set with only contrast warnings MUST read "Contrast warning"
- AND a set with no warnings MUST read "WCAG AA OK"
- AND note that `TokenSetService::applyWarnings()` returns uploader-supplied warnings for a genuine
  custom upload without auditing it, so this ranking is currently only reachable for a custom id
  shadowed by a shipped manifest entry; auditing custom uploads is out of scope for this change and
  the ranking is specified now so the two paths cannot disagree later

#### Scenario: A complete catalogue stays quiet
- GIVEN every shipped set passes the vocabulary audit
- WHEN the settings page is rendered
- THEN no completeness badge MUST be visible for any set
- AND no vocabulary entry MUST appear in any set's `warnings` array

### Requirement: Shipped Token Set Instance Coverage
Every selectable shipped token set — one with an entry in `token-sets.json` whose
`design_system` reads the `--nldesign-*` vocabulary — MUST be measured on four dimensions and
published. Three of the four are GATED: each MUST either be at its bar or be recorded in
`tests/Unit/fixtures/token-set-coverage-allowlist.json` with a reason of at least 20
characters. The fourth is measured and reported and MUST NOT fail anything.

A dimension that is measured but not gated MUST carry a written reason of at least 20
characters under `$reported` in that same fixture, and a gated dimension MUST NOT carry one.
Demoting a dimension is the only edit that lowers the allow-list count with no set improving,
so it MUST be impossible to do silently.

The four dimensions are:

- **bridge** — the number of the `--utrecht-*` custom properties
  `css/systems/nldesign/utrecht-bridge.css` reads that the set declares. MEASURED AND REPORTED,
  NOT GATED: of the bridge's 84 declarations, 42 fall back to a `--nldesign-*` token the set
  itself declares, 38 to a non-colour literal and 3 to a colour literal, so a set that declares
  none of them adopts the design system's component geometry and type scale while still branding
  the component colours from its own semantic layer. The denominator MUST be derived from the
  bridge file with comments stripped, never written as a literal. The dimension does not apply
  to a set whose design system does not link the bridge.
- **font** — the first family of the set's `--nldesign-font-family`, with `var()` chains
  resolved. The bar is that the family has an `@font-face` in a stylesheet the set's own design
  system LINKS, or is a system family, or is declared undistributable in the set's `font`
  block.
- **logo** — the bar is that the set's `theming.logo` names a file.
- **contrast** — the bar is a verdict of `pass` in `docs/reference/contrast-report.json`, which
  MUST be generated by the same service that generates the markdown report, so the audit never
  reimplements the contrast maths in a second runtime.

The audit MUST fail in five distinct cases, and all five MUST be exercised by tests that move
the real data:

1. a set below the bar on a GATED dimension where it is not allow-listed;
2. a set that is allow-listed on a gated dimension it now passes, so the entry MUST be deleted;
3. an allow-list entry whose reason is missing or shorter than 20 characters;
4. a dimension that is measured but not gated and carries no `$reported` reason;
5. a `$reported` reason for a dimension that is in fact gated, or an allow-list entry under a
   dimension nothing gates.

The measurement MUST be published as a generated reference page
(`docs/reference/token-set-coverage.md`), the page MUST record the counts it was generated
from, and the page MUST be covered by a staleness check.

A token file with no entry in `token-sets.json` is not selectable and MUST NOT be measured on
these four dimensions; `css/tokens/conduction.css` is the shared role layer, not a theme.

#### Scenario: A set that declares no component tokens is reported, not failed
@e2e exclude No browser is involved: the audit is a filesystem measurement over css/tokens/ and css/systems/nldesign/utrecht-bridge.css, and no surface on an instance shows a bridge figure. tests/vitest/tokenSetCoverage.spec.js asserts the figure is published for every bridge-zero set and that none of them is reported as a failure.
- GIVEN `css/tokens/zwolle.css` declares none of the `--utrecht-*` names the bridge reads
- WHEN the coverage audit runs
- THEN its `bridge` figure MUST be `0` of the number the bridge file itself contains
- AND the published report MUST carry that figure
- AND the audit MUST NOT report it as a failure, and MUST NOT require an allow-list entry for it

#### Scenario: A dimension cannot leave the gate without a written reason
@e2e exclude The GIVEN is the state of a test fixture read by a CLI, not of a running Nextcloud. tests/vitest/tokenSetCoverage.spec.js proves both halves with probes: an empty `$reported` is reported as reasonless, and a `$reported` entry for a gated dimension is reported as stale.
- GIVEN a dimension the audit measures but does not gate
- WHEN its `$reported` reason is missing or shorter than 20 characters
- THEN `node scripts/audit-token-sets.mjs --check` MUST exit non-zero
- AND a `$reported` reason for a dimension that IS gated MUST also fail
- BECAUSE demoting a dimension lowers the allow-list count with nothing fixed

#### Scenario: An allow-listed set that starts passing fails the gate until the entry is deleted
@e2e exclude The GIVEN cannot be produced on an instance: it is a state of a test fixture read by a CLI, not of a running Nextcloud. tests/vitest/tokenSetCoverage.spec.js proves it with a probe that raises a listed set above the bar, and the CLI was run with an entry deleted by hand to confirm it exits 1.
- GIVEN `tests/Unit/fixtures/token-set-coverage-allowlist.json` lists `zwolle` under `logo`
- WHEN `zwolle` gains a logo and its `logo` dimension starts passing
- THEN the audit MUST report the entry as one that now passes
- AND `node scripts/audit-token-sets.mjs --check` MUST exit non-zero
- AND the gate MUST pass again only once the entry is deleted

#### Scenario: An allow-list entry with no reason is not an allow-list entry
@e2e exclude The GIVEN is a test fixture value, not instance state. tests/vitest/tokenSetCoverage.spec.js asserts a reason under 20 characters is reported.
- GIVEN an entry whose value is an empty string or a word such as `todo`
- WHEN the audit runs
- THEN it MUST be reported as having no usable reason
- AND the gate MUST exit non-zero

#### Scenario: The denominator comes from the bridge, not from a constant
@e2e exclude The GIVEN is the content of a stylesheet in the package, which no instance can change. tests/vitest/tokenSetCoverage.spec.js recomputes the denominator from the file and compares it to the audit's.
- GIVEN `css/systems/nldesign/utrecht-bridge.css` documents its own pattern in a comment that
  names `--utrecht-Y`
- WHEN the audit counts the names the bridge reads
- THEN comments MUST be stripped first
- AND the denominator MUST equal the number of distinct `--utrecht-*` names outside comments

### Requirement: A Set Says When Its Typeface Cannot Be Served
A shipped token set MUST NOT name a typeface that no stylesheet its design system links
declares without recording, in its `token-sets.json` entry, that the family cannot be
redistributed. The record MUST carry the family, `selfHosted: false`, a licence position, the
licence holder where known, the action an administrator takes (`upload` or `acknowledge`), and
a note stating what was checked.

Thematiq MUST NOT bundle a typeface it may not redistribute, and MUST NOT substitute a
differently-licensed file under the name of one it may not ship.

The admin UI MUST surface the record on the same `warnings` channel the contrast and
vocabulary findings already use, naming the family, the licence position and the action, so an
administrator learns it from the product rather than from a page that renders a substitute in
silence.

A family the operating system supplies (Arial, the CSS generics) MUST NOT raise a warning:
there is nothing to self-host and nothing to ask for.

#### Scenario: A licensed family is refused and declared
@e2e exclude covered by tests/Unit/Service/TokenSetFontAuditTest.php::testAnUndistributableFamilyCarriesItsLicencePositionAndAction (phpunit) and tests/vitest/admin-apply-dialog-writes.spec.js::names the licensed family, its licence position and the action when the set cannot serve its typeface (vitest)
- GIVEN `css/tokens/vng.css` declares `--nldesign-font-family: 'Avenir', ...`
- AND no stylesheet the `nldesign` design system links declares an `@font-face` for Avenir
- WHEN the typeface audit runs for `vng`
- THEN its `token-sets.json` entry MUST carry a `font` block naming Avenir, `selfHosted: false`,
  a licence position and an action
- AND `TokenSetFontAuditService::warningsFor()` MUST return exactly one warning of kind `font`
- AND the admin apply dialog MUST show the family, the licence position and the action

#### Scenario: A family behind a var() chain is resolved before it is judged
@e2e exclude No surface shows the resolved family name. tests/Unit/Service/TokenSetFontAuditTest.php::testAFamilyBehindAVarChainIsResolved asserts the set still writes a var() and that the audited family is Figtree.
- GIVEN `css/tokens/conduction-new.css` declares
  `--nldesign-font-family: var(--conduction-typography-font-family-body)`
- AND that token resolves through one more indirection to `Figtree`
- WHEN the typeface audit runs
- THEN the audited family MUST be `Figtree`, not the literal `var(...)` text

#### Scenario: A face declared in a stylesheet nothing links does not count as served
@e2e exclude The GIVEN is a packaging state: a CSS file absent from every design system's stylesheets list. tests/Unit/Service/TokenSetFontAuditTest.php::testTheAuditDistinguishesAServedFamilyFromAnUnservedOne judges the same set file against a system that links nothing and gets the unserved verdict.
- GIVEN an `@font-face` for a family exists only in a CSS file that no design system's
  `stylesheets` list names
- WHEN the typeface audit runs for a set naming that family
- THEN the family MUST NOT be reported as self-hosted

#### Scenario: A system font raises nothing
@e2e exclude The assertion is the ABSENCE of a banner, which a browser test can only confirm for one set at a time. tests/Unit/Service/TokenSetFontAuditTest.php::testASystemFamilyIsNotReportedAsMissing asserts tilburg's Arial returns no warning at all.
- GIVEN `css/tokens/tilburg.css` names `Arial`
- WHEN the typeface audit runs
- THEN the verdict MUST be `system`
- AND no warning MUST be returned

#### Scenario: A declared block that has become wrong fails the gate
@e2e exclude The GIVEN is a drifted repository file, not instance state. tests/Unit/Service/TokenSetFontAuditTest.php::testADeclaredFontBlockMatchesTheSetsOwnCss asserts both halves of the drift.
- GIVEN a set carries a `font` block for a family it no longer names, or for a family that is
  now self-hosted
- WHEN the typeface gate runs
- THEN it MUST fail and name the drift

### Requirement: Converted Sets Carry Provenance And Are Reproducible From It
A shipped `css/tokens/{id}.css` whose header names `TokenSetConverterService` (38 sets when this
change was archived) MUST carry a provenance block naming its input kind, its upstream source and
version, the converter version, the mapping table SHA-256 and the applied / adapted / kept / skipped
counts, and MUST be reproducible by re-running the converter over that recorded source, which is what
the nightly sync (`scripts/sync-upstream-tokens.mjs`) does. A set built from a brand file MUST keep
`scripts/generate-brand-set.mjs` as its entry point and MUST name it in its header; a hand-authored
set is neither. The sync MUST regenerate converted sets only and MUST leave brand-file and
hand-authored sets untouched, because their values are a person's or a brand file's choice, not the
converter's.

#### Scenario: A converted set records what produced it
@e2e exclude Filesystem shape — tests/Unit/TokenSetProvenanceTest.php over css/tokens/*.css
- GIVEN any shipped set whose header names `TokenSetConverterService`
- WHEN its file is inspected
- THEN it MUST contain a provenance comment with the input kind, the source, the converter version
  and the mapping table SHA-256
- AND the applied / adapted / kept / skipped counts MUST be present

#### Scenario: A brand-file set names its generator, not the converter
@e2e exclude Filesystem shape — tests/Unit/TokenSetProvenanceTest.php over css/tokens/*.css
- GIVEN a shipped set built from a brand file (for example `denhaag` or `example-gemeente`)
- WHEN its header is inspected
- THEN it MUST name `scripts/generate-brand-set.mjs`
- AND it MUST NOT carry a converter provenance block

#### Scenario: The sync re-converts converted sets and leaves the others alone
@e2e exclude Regeneration logic — tests/vitest/syncUpstreamTokens.spec.js (classifySet)
- GIVEN the nightly sync runs over an upstream themes checkout
- WHEN it classifies the shipped sets
- THEN a set carrying the converter header and an upstream source MUST be re-converted from it
- AND a brand-file or hand-authored set MUST be reported as hand authored and MUST NOT be written

#### Scenario: Converting the same input twice gives the same file
@e2e exclude Regeneration check — `npm run convert:theme:check` and TokenSetConverterParityTest
- GIVEN the committed converter fixtures under `tests/Unit/fixtures/converter/`
- WHEN the converter is re-run over them
- THEN the emitted CSS MUST be byte-equal to the committed expectation in both runtimes
- AND the check command MUST exit non-zero when it is not

### Requirement: The declaration scanner ignores comments
The scanner that reads custom-property declarations for the brand-set generator and the partial
role fill (`readDeclarations()` in `scripts/generate-brand-set.mjs`) MUST remove every `/* ... */`
comment before it scans, so that prose in a comment (an apostrophe, a token name in backticks)
never opens a quote or starts a declaration. A comment opener inside a quoted value (a data URI)
MUST be read as content, not as a comment. The role layer `css/tokens/vng.css` MUST yield its whole
`--nldesign-*` semantic layer to the scanner, which its document-surface comment used to swallow.

#### Scenario: A comment with an apostrophe and a token name swallows nothing
@e2e exclude covered by tests/vitest/brandSetDeclarationComments.spec.js::does not read a token named inside a comment as a declaration (vitest)
- GIVEN a stylesheet whose comment reads "VNG's own surface, declared as `--utrecht-document-background-color: ...`"
- AND the declarations `--nldesign-color-background` and `--nldesign-logo-url` follow it
- WHEN the scanner reads the sheet
- THEN it MUST return exactly those two declarations, in order
- AND it MUST NOT return a declaration named in the comment

#### Scenario: The role layer's semantic layer is read in full
@e2e exclude Parser shape, covered by tests/vitest/brandSetDeclarationComments.spec.js
- GIVEN `css/tokens/vng.css` as shipped
- WHEN the scanner reads it
- THEN the effective declarations MUST include `--nldesign-color-background`, `--nldesign-color-primary-hover`, `--nldesign-color-primary-light`, `--nldesign-color-primary-light-hover` and `--nldesign-logo-url`
- AND they MUST equal the declarations read from the same sheet with its comments removed first

### Requirement: The Known-Incomplete Allow-List Is Empty
`tests/Unit/fixtures/token-set-vocabulary-allowlist.json` MUST hold an empty `sets` array, and
`TokenSetVocabularyTest` MUST guard every auditable shipped set with no exemption. A set whose design
system loads no stylesheet (`nextcloud`, design system `none`) is the documented non-audited case;
`summer-breeze` is audited against its own vocabulary (see the next requirement).

#### Scenario: Every auditable shipped set is complete
@e2e exclude Filesystem audit — PHPUnit on TokenSetVocabularyAuditService and `npm run audit:token-sets`
- GIVEN every shipped set
- WHEN the vocabulary audit runs over every `css/tokens/*.css`
- THEN every audited set MUST report `complete`
- AND only sets of a design system that loads no stylesheet MUST be reported as not audited
- AND the allow-list MUST be empty

#### Scenario: A newly added incomplete set fails the gate immediately
@e2e exclude Filesystem audit — PHPUnit gate
- GIVEN a new shipped set that declares none of the required semantic tokens
- WHEN the gate runs
- THEN it MUST fail, naming the set and the missing tokens
- AND the failure MUST NOT be suppressible by adding the set to the allow-list

### Requirement: Summer Breeze Keeps Its Own Vocabulary
`summer-breeze` MUST NOT be given an `--nldesign-*` semantic layer and MUST NOT be converted: its
stylesheets read its own `--summer-*` vocabulary, and the audit judges it against that vocabulary
("A design system with its own vocabulary is audited against it").

#### Scenario: Summer Breeze declares no nldesign layer
@e2e exclude Filesystem shape — tests/Unit/TokenSetProvenanceTest.php; the rendered result is covered by tests/e2e/spec-coverage/summer-breeze.spec.ts
- GIVEN `css/tokens/summer-breeze.css`
- WHEN its declarations are read, comments removed
- THEN it MUST declare no `--nldesign-*` custom property
- AND it MUST carry no converter provenance block
- AND the vocabulary audit MUST report it auditable and complete against `--summer-*`

### Requirement: Token Set Manifest Entries Agree With Their CSS
Extends the stage 1 `primaryMismatch` rule from a detection to a guarantee: a shipped set's
`token-sets.json` `theming.primary_color` MUST equal its `--nldesign-color-primary` after hex
normalisation, and the converter MUST route a theme's page background to the manifest entry's
`theming.background_color` rather than to the content background.

#### Scenario: The manifest primary follows the CSS, not the reverse
@e2e exclude Filesystem audit — tests/Unit/TokenSetVocabularyTest.php::testEveryShippedSetIsCompleteOrAllowListed
- GIVEN `xxllnc`, whose manifest primary contradicted its CSS before this change
- WHEN the vocabulary audit runs over every shipped set
- THEN `primaryMismatch` MUST be false for every shipped set

#### Scenario: A converted page background lands in the manifest entry
@e2e exclude Pure conversion — tests/vitest/tokenConverter.spec.js and the parity suite
- GIVEN a theme whose source declares a page background colour
- WHEN it is converted
- THEN the returned manifest entry's `theming.background_color` MUST carry that colour
- AND the CSS MUST NOT target `--color-main-background`

### Requirement: An example municipality set ships beside the example school sets
The app MUST ship a token set with id `example-gemeente` and name "(EXAMPLE) Gemeente", built
the way the four example school sets are built: a brand source file
`scripts/brands/example-gemeente.json`, a generated `css/tokens/example-gemeente.css` with the
same four sections (palette, own component mapping, shared role layer, `--nldesign-*` layer),
a generated dark variant, a manifest entry in `token-sets.json` and a logo at
`img/logos/example-gemeente.svg`. Its description MUST say it is fictional and not a real
organisation.

#### Scenario: The set is listed and selectable
@e2e tests/e2e/spec-coverage/example-gemeente-set.spec.ts
- **GIVEN** the app installed from this change
- **WHEN** an admin opens the token set dropdown
- **THEN** "(EXAMPLE) Gemeente" MUST be listed beside the four example school sets
- **AND** applying it MUST set the primary colour to `#12506B` and the logo to `img/logos/example-gemeente.svg`

#### Scenario: The generated file is reproducible
- **GIVEN** `scripts/brands/example-gemeente.json` unchanged
- **WHEN** `scripts/generate-brand-set.mjs` runs twice
- **THEN** both runs MUST write a byte-identical `css/tokens/example-gemeente.css`
- **AND** the file MUST hold exactly one flat `:root` block

@e2e exclude covered by tests/vitest/exampleGemeenteReproducible.spec.js (vitest)

### Requirement: The example municipality palette is the palette of the approved mockups
The set MUST carry the values the approved mockups declare in `portal.css`: primary `#12506B`,
primary hover `#0B3648`, primary light `#E7F1F5`, accent `#8F4A00`, soft surface `#F5F7F8`,
text `#1B1A18`, muted text `#55514C`, success `#17603A` on `#E6F3EB`, warning `#7A4800` on
`#FCF1D8`, error `#9C231C` on `#FCEBE9` and info `#1D4F91` on `#E8F0FB`. A ramp step the
mockups leave open MUST be chosen so that every step a component can put text on, or under
white text, reaches 4.5:1 against white, and the brand file MUST record the source of each
step.

#### Scenario: The set passes the contrast audit
@e2e exclude The shipped contrast audit and its committed report, no page involved: PHPUnit tests/Unit/TokenSetContrastAuditTest.php (testDocumentedAaSetsMeetAa, testReportIsDeterministicAndComplete) and tests/Unit/Service/DenhaagContrastPairsTest.php (testTheAuditCarriesTheDenhaagPairs, testTheReportListsTheDenhaagPairs)
- **GIVEN** the generated `example-gemeente` set
- **WHEN** the shipped token set contrast audit runs
- **THEN** primary against primary text MUST be `AA` (8.80:1)
- **AND** primary against the background MUST be `AA`
- **AND** the set MUST appear in `docs/reference/contrast-report.md`

#### Scenario: A ramp step without a source is refused
@e2e exclude Build-time refusal of the generator, no page involved: vitest tests/vitest/brandSetRampSources.spec.js (names a step whose from is missing or empty)
- **GIVEN** a step in the `ramp` of `scripts/brands/example-gemeente.json` without a `from`
- **WHEN** the generator runs
- **THEN** the generator MUST refuse to write the file and MUST name the step

### Requirement: The example municipality set names a font the app ships
The set MUST name Source Sans 3 as its font family, and the app MUST bundle Source Sans 3 in
weights 400, 600 and 700 (latin subset, woff2) under the SIL Open Font License 1.1, with the
licence recorded in `REUSE.toml`. The family stack MUST end in a generic fallback.

#### Scenario: The font loads from the app
@e2e tests/e2e/spec-coverage/example-gemeente-set.spec.ts
- **GIVEN** the `example-gemeente` set active
- **WHEN** a page renders body text
- **THEN** the computed font family MUST resolve to Source Sans 3 from the app's own `css/fonts/` files
- **AND** no request MUST go to a third-party font host

### Requirement: Community brand sets sit beside the government ones

The shipped catalogue MUST include brand sets for organisations that are not a municipality, a
province or VNG, maintained in the same way and selectable in the same list. Each MUST ship its token
file.

#### Scenario: An open-source community picks its own brand
@e2e exclude Catalogue content; covered by PHPUnit (CapabilityRowsTest::testTheCatalogueHoldsCommunitySetsBesideTheGovernmentOnes)
- GIVEN an administrator opens the token set list
- WHEN they look for `OpenCatalogi` or `Demodam`
- THEN both MUST be listed and selectable

### Requirement: The KVK Set Draws The Apps Menu As Cards
With the KVK set active the apps menu MUST be a 760px panel with 8px corners; every app MUST be a card with a 1px
subtle border and 8px corners showing the icon (in the set's highlight colour) over the name over its purpose line;
the open app MUST show the primary's light tint and a petrol border; an external system's icon MUST be petrol. Folded
cards MUST stay hidden. The rules MUST live in the set's override file, so other sets keep their menu.

#### Scenario: Cards from set tokens
@e2e exclude covered by tests/vitest/kvkAppMenu.spec.js::draws an app as a bordered card, icon over name over purpose (vitest) and tests/vitest/kvkAppMenu.spec.js::keeps folded cards folded (vitest) and tests/vitest/kvkAppMenu.spec.js::leaves the shared menu sheet alone (vitest)
- GIVEN `css/token-overrides/kvk.css`
- WHEN it is read
- THEN the entry rule MUST set a column layout, a 1px `--kvk-basis-color-default-border-subtle` border and 8px corners
- AND the folded entry rule MUST set `display: none !important`
- AND `css/app-menu.css` MUST still set the 720px panel and name no kvk token

### Requirement: The KVK Contacts Button Draws The Board's Card
With the kvk set the top bar's contacts button MUST draw a card with a solid person (the board's path);
the workplace header's own contacts glyph MUST stay unchanged for every other set.

#### Scenario: KVK top bar
@e2e exclude covered by tests/vitest/kvkHeader.spec.js::'draws the contacts button as the board card with a solid person' (vitest)
- GIVEN the kvk set
- WHEN any page is drawn
- THEN the contacts icon MUST be the outlined card with a solid head and shoulders, without bars above and below

### Requirement: The KVK Set Draws The Corners Of Its Boards
With the KVK set active, the corners MUST be the ones the kvk boards draw: controls 4px; dialogs
(and the board dialog's card) and the create menu 8px; Nextcloud's container radii, the board
look's cards, dashboard widgets, KPI tiles, the detail header card, navigation entries and the
content area square ("everything square in KvK", Ruben, 5 Dec 2026), the content area also flush
to the window. The values MUST live in the set's own override file (`css/token-overrides/kvk.css`) and
MUST be radii only, no colours, so that no other set's corners change.

#### Scenario: The set's override file carries the board corners
@e2e exclude read from the set's own file; tests/vitest/kvkCorners.spec.js (vitest) asserts each declaration below, and that the file sets radii only and no shared sheet names the corners.
- GIVEN `css/token-overrides/kvk.css`
- WHEN it is read
- THEN `--nldesign-nc-border-radius-container-large` MUST be `0px` and
  `--nldesign-component-dialog-border-radius` `8px`
- AND `--cn-board-control-radius` MUST be `4px` and `--cn-board-card-radius` `0px` under
  `body .cn-look-board`, and `8px` under `body .cn-dialog-board`
- AND `--body-container-radius` and `--body-container-margin` MUST be `0px`
- AND `--cn-detail-header-card-radius` and `--cn-kpi-radius` MUST be `0px`
- AND it MUST hold no hex or rgb colour literal

#### Scenario: Other sets keep their corners
@e2e exclude covered by tests/vitest/kvkCorners.spec.js::keep their corners: no shared sheet names the corners KVK sets (vitest: the shared sheets are read)
- GIVEN the shared sheets (`css/systems/**`, `css/*.css`)
- WHEN they are read
- THEN none of them MUST name `--cn-board-control-radius`, `--cn-kpi-radius` or `--cn-detail-header-card-radius`

### Requirement: A Set Can Ask For A Written Create Button
With the custom property `--thematiq-quick-add-labelled` set to `1` on the root, the top bar's Quick add button MUST
carry a visible label: the text of the open app's navigation create button, else the Quick add menu's title. The
label MUST be the button's accessible name (no `aria-label`). Without the property the button MUST stay the round,
unlabelled button with the `Quick add` label.

#### Scenario: Unlabelled by default
@e2e tests/e2e/spec-coverage/kvk-sidebar-and-headings.spec.ts
- GIVEN no set property
- WHEN the bar is drawn
- THEN the button MUST have `aria-label` "Quick add" and no `.thematiq-quick-add__label`

#### Scenario: The open app's own words
@e2e exclude covered by tests/vitest/headerCreate.spec.js::writes the open app create label when the set asks for it (vitest)
- GIVEN `--thematiq-quick-add-labelled: 1` and an app navigation create button reading "Nieuwe zaak"
- WHEN the bar is drawn
- THEN the button MUST read "Nieuwe zaak" and carry no `aria-label`

### Requirement: The KVK Set Draws The End Of Its Top Bar As The Board
With the KVK set active the top bar MUST be 75px high with its row under the 6px band, the create button MUST be
the shared unlabelled button drawn as a 40px square in the set's action colour with 4px corners (no written label,
as board kvk/Header draws it), the search field MUST be white, 40px high, at most
420px wide with 4px corners, the new-notification mark MUST use the set's badge colour and the avatar MUST be a
36px petrol circle. Other sets MUST keep the 68px bar and the round button.

#### Scenario: The sheet draws the board
@e2e exclude covered by tests/vitest/kvkHeader.spec.js::is 75px high with the row centred under the 6px band and tests/vitest/kvkHeader.spec.js::draws the create button as a magenta 40px square with 4px corners, no written label (vitest); the other sets keep 68px and the round plus per tests/vitest/kvkHeader.spec.js::leaves the shared bar alone: other sets keep 68px and the round plus
- GIVEN `css/token-overrides/kvk.css`
- WHEN it is read
- THEN it MUST set `--header-height: 75px` and the rules above from set tokens
- AND it MUST NOT set `--thematiq-quick-add-labelled`, so the create button carries no written label
- AND `css/workplace-layout.css` MUST still set `--header-height: 68px`

### Requirement: The KVK Set Draws Headings In Its Heading Face And Colour
With the KVK set active, headings MUST use the set's heading font family (Ciutadella first, then
Roboto), weight and colour, by mapping `--kvk-basis-heading-*` onto the generic
`--nldesign-component-heading-*` tokens in the set's own override file. In the dark, heading
colours MUST follow the set's dark heading colour. A list page title in the board look MUST be
32px in the heading face and colour. No other set's headings may change.

#### Scenario: Headings read the set's heading tokens
@e2e exclude covered by tests/vitest/kvkHeadings.spec.js::maps the set heading tokens onto the generic heading tokens (vitest: the :root block of the set's own file)
- GIVEN `css/token-overrides/kvk.css`
- WHEN its `:root` heading block is read
- THEN `--nldesign-component-heading-font-family` MUST be `var(--kvk-basis-heading-font-family)`
- AND `--nldesign-component-heading-color` MUST be `var(--kvk-basis-heading-color)`

#### Scenario: Dark headings keep the set's dark heading colour
@e2e exclude covered by tests/vitest/kvkHeadings.spec.js::keeps the set dark heading colour on every level in both dark scopes (vitest)
- GIVEN `css/token-overrides/kvk.css`
- WHEN the rule for `:root body[data-theme-dark]` that sets heading colours is read
- THEN every heading colour token, levels 1 to 6 included, MUST be `var(--kvk-basis-heading-color)`

#### Scenario: The list title is 32px
@e2e exclude covered by tests/vitest/kvkHeadings.spec.js::draws the board-look list title 32px in the heading face and colour (vitest)
- GIVEN `css/token-overrides/kvk.css`
- WHEN the rule for `.cn-page-header__title` is read
- THEN its size MUST be `32px` and its colour `var(--nldesign-component-heading-color)`
- AND it MUST name `--nldesign-color-on-surface` as the heading colour, which the design system's
  heading-visibility rule paints with `!important`

#### Scenario: Navigation section labels keep the body face
@e2e exclude covered by tests/vitest/kvkHeadings.spec.js::keeps the navigation section labels in the body face (vitest)
- GIVEN `css/token-overrides/kvk.css`
- WHEN the rule for `.app-navigation-caption__name` (an h2) is read
- THEN its font family MUST be `var(--nldesign-font-family)` with `!important`

#### Scenario: Ciutadella has a fallback
@e2e exclude the font stack is read from css/tokens/kvk.css; vitest tests/vitest/kvkHeadings.spec.js::names Ciutadella first with a shipped face behind it
- GIVEN `css/tokens/kvk.css`
- WHEN `--kvk-basis-heading-font-family` is read
- THEN it MUST name Ciutadella first and a shipped face after it

### Requirement: The KVK Set Draws The Sidebar Of Its Board
With the KVK set active, the app navigation MUST be drawn as board kvk/Sidebar draws it: the create
button in the set's action colour at 42px, rows of 40px in 15px, the selected entry in the
primary's light tint with a primary 500 label and a straight 3px primary line on its leading edge,
count badges in the set's badge colours as 22px circles, and section labels in 12px 500 capitals.
The rules MUST live in the set's own override file and MUST read the set's tokens, no colour
literals, so that no other set's navigation changes.

#### Scenario: The create button wears the action colour
@e2e exclude covered by tests/vitest/kvkSidebar.spec.js::draws the create button in the action colour, 42px (vitest: read from the set's own file)
- GIVEN `css/token-overrides/kvk.css`
- WHEN the rule for `.app-navigation-new .button-vue` is read
- THEN its background MUST be `var(--nldesign-color-action)` and its height `42px`

#### Scenario: The selected entry has a straight primary line
@e2e exclude covered by tests/vitest/kvkSidebar.spec.js::draws the selected entry as a light tint with a straight 3px primary line (vitest: read from the set's own file)
- GIVEN `css/token-overrides/kvk.css`
- WHEN the rule for the selected navigation entry is read
- THEN its background MUST be `var(--nldesign-color-primary-light)`
- AND it MUST draw `inset 3px 0 0 var(--nldesign-color-primary)`
- AND Nextcloud's own leading bar MUST be hidden

#### Scenario: Counts are the set's badge
@e2e exclude covered by tests/vitest/kvkSidebar.spec.js::draws counts in the set badge colours, 22px round (vitest)
- GIVEN `css/token-overrides/kvk.css`
- WHEN the rule for the navigation's `.counter-bubble__counter` is read
- THEN its background MUST be `var(--nldesign-component-badge-background-color)`

### Requirement: The KVK Set Draws Its Pinned Apps As Text Tabs
With the KVK set active, a pinned app in the top bar MUST show the app's name as a text tab 40px high without the
icon tile, also when top bar titles are off; the open app MUST show the set's light petrol background, petrol
text and a 3px magenta line along its foot. The rules MUST live in the set's own override file and use the set's
tokens, so other sets keep their icon pins.

#### Scenario: A pin is a text tab
@e2e exclude covered by tests/vitest/kvkHeader.spec.js::draws a pin as a text tab without the icon tile, with writes the name when the bar has no titles and marks the open app in light petrol, petrol text and a magenta foot line (vitest)
- GIVEN `css/token-overrides/kvk.css`
- WHEN it is read
- THEN the pin rule MUST set `width: auto`, `height: 40px` and `padding: 0 12px`, and hide `.thematiq-app-pins__icon`
- AND a pin without `data-thematiq-titled` MUST write `attr(data-thematiq-name)`
- AND the `aria-current='page'` pin MUST use `--kvk-basis-color-accent-1-bg-subtle`, `--kvk-basis-color-accent-1-color-default` and an inset 3px `--kvk-basis-color-action-1-bg-default` line

#### Scenario: Other sets keep their icon pins
@e2e exclude covered by tests/vitest/kvkHeader.spec.js::leaves the shared pin sheets alone: other sets keep their icon pins (vitest)
- GIVEN `css/app-menu.css`
- WHEN it is read
- THEN a pin MUST still be 40px wide and no shared rule writes the pin's name from the attribute

### Requirement: The Wordmark Bar Logo Leaves The Divider To The Brand Block
With `workplace_bar_logo` set to `wordmark`, the brand block MUST draw the theming header logo, then the organisation
over the app's name, then the block's own divider. The logo MUST NOT draw a divider of its own.

#### Scenario: One divider, after the label
@e2e exclude covered by tests/vitest/kvkHeader.spec.js::draws the logo without a divider of its own: the block draws it after the label (vitest)
- GIVEN `css/header-bar-logo-wordmark.css`
- WHEN the logo rule is read
- THEN its background MUST be the header logo only, with no `linear-gradient` layer

### Requirement: A set that squares its widget cards squares launchpad's loading cards too

A token set whose loaded widget cards are square SHALL set launchpad's `--lp-first-paint-card-radius` to `0px`, and a
set whose loaded cards carry a top line SHALL set `--lp-first-paint-card-accent` to that line, so the loading page
looks like the loaded page. A set that sets neither keeps launchpad's default loading card.

#### Scenario: The kvk set
@e2e exclude covered by tests/vitest/firstPaintCardOptions.spec.js::'kvk draws its loading cards square with the orange top line' (vitest)
- **GIVEN** the kvk set is active
- **WHEN** launchpad's start page shows its loading cards
- **THEN** they MUST be square with the 4px orange line along the top, as the loaded widget cards

#### Scenario: The baarn set
@e2e exclude covered by tests/vitest/firstPaintCardOptions.spec.js::'baarn draws its loading cards square, as its loaded widget cards' (vitest)
- **GIVEN** the baarn set is active (its loaded widget cards are square, no top line)
- **WHEN** launchpad's start page shows its loading cards
- **THEN** they MUST be square, with launchpad's default frame

#### Scenario: The zuiddrecht set
@e2e exclude covered by tests/vitest/firstPaintCardOptions.spec.js::'no other set names the options' (vitest)
- **GIVEN** the zuiddrecht set is active
- **WHEN** the loading cards show
- **THEN** they MUST keep launchpad's default corner and frame

### Requirement: The kvk set names the website tokens of its portal boards

The kvk token set SHALL name the website tokens its portal boards draw: a 1212px content column with
24px gutters outside it (1260px with them) and a 1212px header column, square corners, a #d9d9d9 card line, #aa418c under the tab
on screen, a 44/52px page title, and the hero band's 48px and 56px room. A workplace page SHALL not
change.

#### Scenario: The portal's content column
@e2e exclude covered in part by tests/vitest/kvkPortalContentColumn.spec.js (vitest: the set's page width, gutter and header width put the content column at x 114 on a 1440px screen). Not asserted: that the portal's own sheet reads those tokens and the rendered position of the logo, title and tiles, which live in portaliq
- **GIVEN** a portal on the kvk set at 1440px wide
- **WHEN** a visitor opens its start page
- **THEN** the logo, the title and the task tiles start at x 114

#### Scenario: The workplace is untouched
@e2e exclude a property of the shipped stylesheets, the same on every workplace page; tests/vitest/kvkWorkplaceUntouched.spec.js (vitest) asserts no stylesheet outside the token files and the portal bridge reads a website token kvk names, and that kvk's own file feeds them only into portal-only tokens.
- **GIVEN** an instance on the kvk set
- **WHEN** a member opens a workplace page
- **THEN** no website token is read and the page renders as before

### Requirement: A set may give its website headings a colour and face of their own

The public bridge SHALL read `--nldesign-website-heading-color` and
`--nldesign-website-heading-font-family` before the heading colour and face it uses today. A set
that names neither SHALL render its website headings as before.

#### Scenario: The kvk portal's headings
@e2e exclude covered by tests/vitest/kvkPortalHeadings.spec.js::sets heading level %i in Ciutadella, Roboto behind it, in #00526e (vitest)
- **GIVEN** a portal on the kvk set
- **WHEN** a visitor opens its start page
- **THEN** its headings are set in Ciutadella (Roboto where it is missing) in #00526e

### Requirement: The kvk set draws every card, panel and tab panel square

While the kvk token set is active, every card, panel, container and tab panel of the Conduction apps and of Nextcloud's
own container surfaces SHALL have radius 0. Buttons, fields and selects SHALL keep the set's 4px control radius and
dialogs SHALL keep 8px. No other set SHALL change.

#### Scenario: The case page
@e2e exclude covered by tests/vitest/kvkCorners.spec.js::'squares the cards the library rounds with a fixed corner', 'squares the case tabs and overview cards, Termijn actions as 4px buttons' and 'keeps the controls at the set token, 4px' (vitest)

- **GIVEN** the kvk token set is active
- **WHEN** Sanne opens a case in Dossiq
- **THEN** the "Wat nu?" card, the tab panel under Overzicht and the card "Adres in de BAG" have square corners
- **AND** the buttons on the page keep 4px corners

#### Scenario: The case page, second pass (6 Dec 2026)
@e2e exclude read from the set's own file; tests/vitest/kvkCorners.spec.js (vitest, 'squares the case tabs and overview cards, Termijn actions as 4px buttons' and 'squares the case tabs only: their count badges and the status pill stay round') asserts each rule and that no rule squares a badge, counter or pill.

- **GIVEN** the kvk token set is active
- **WHEN** Sanne opens case HR-2026-0412 on its Overzicht tab
- **THEN** the tabs Overzicht, Bestanden, Taken and Historie have square corners
- **AND** the overview cards "Adres in de BAG" and "Andere inschrijvingen op dit adres" have square corners
- **AND** the Termijn card's actions Verdagen and Termijn opschorten are 4px buttons, not pills
- **AND** the tab count badges and the "Bestaat" pill stay round, as the boards draw them

#### Scenario: A dialog keeps its corners
@e2e exclude covered by tests/vitest/kvkCorners.spec.js::'squares Nextcloud cards and keeps dialogs at 8px' (vitest)

- **GIVEN** the kvk token set is active
- **WHEN** a dialog opens from the case page
- **THEN** its frame has 8px corners

#### Scenario: Zuiddrecht keeps its corners
@e2e exclude covered by tests/vitest/kvkCorners.spec.js::'keep their corners: no shared sheet names the corners KVK sets' (vitest)

- **GIVEN** the zuiddrecht token set is active
- **WHEN** a case page renders
- **THEN** its cards keep the radius they had

### Requirement: A set that holds launchpad's start page in a column holds its loading page there too

A token set that holds launchpad's loaded start page in a narrower column, or spaces its widget cards differently,
SHALL set launchpad's `--lp-first-paint-column-width` to that column's width and `--lp-first-paint-item-margin` to the
space between cards, so the loading page sits where the loaded page sits. A set that sets neither keeps launchpad's
full-width loading page with 8px between cards.

#### Scenario: The kvk set
@e2e exclude covered by tests/vitest/firstPaintCardOptions.spec.js::'kvk and rijkshuisstijl hold the loading page in their 1280px start page column, 10px between cards' (vitest)
- **GIVEN** the kvk set is active (its start page column is 1280px with 10px between cards)
- **WHEN** launchpad's start page shows its loading page at 1440px
- **THEN** the loading frames MUST sit where the loaded cards sit, within 1 px

#### Scenario: The zuiddrecht set
@e2e exclude covered by tests/vitest/firstPaintCardOptions.spec.js::'no other set names the column options' (vitest)
- **GIVEN** the zuiddrecht set is active
- **WHEN** the loading page shows
- **THEN** it MUST run the full width with launchpad's default 8px between cards

## Current Implementation Status

**Fully implemented:**
- Filesystem-based discovery: `TokenSetService::getAvailableTokenSets()` scans `css/tokens/` for `.css` files and merges metadata from `token-sets.json` (`lib/Service/TokenSetService.php` lines 62-98)
- Metadata merging: `readManifest()` reads `token-sets.json`, indexes by `id`, merges `name`, `description`, `design_system`, and optional `theming` object (lines 127-151)
- Auto-generated names for CSS files without manifest entry: `formatName()` uses `ucwords(str_replace('-', ' ', $id))` (lines 160-163)
- Default design_system "nldesign" for entries without manifest (line 83)
- Manifest entries without CSS files are excluded
- Alphabetical sort by name (case-insensitive): `usort()` with `strcasecmp` (line 95)
- Malformed/missing manifest: `readManifest()` returns `[]` on invalid JSON, missing file, or unreadable file
- Active token set storage: Default `'nextcloud'` via `IConfig::getAppValue()` in `Application.php`, `Admin::getForm()` and `Capabilities`
- Token set validation: `isValidTokenSet()` checks for path traversal (`/` and `..`) and verifies CSS file existence (lines 107-118)
- API endpoints: tokensets GET, tokenset POST and tokenset-preview GET (the tokenset GET route was removed for #664; the capability serves reads)
- Admin-only access: `@AuthorizedAdminSetting` annotation on all endpoints
- Token set count: 39+ CSS files in `css/tokens/`, manifest with corresponding entries
- Required token sets present: rijkshuisstijl, amsterdam, utrecht, rotterdam, denhaag, nextcloud all exist
- Token set preview: `SettingsController::getTokenSetPreview()` uses `TokenSetPreviewService::getResolvedColors()` (lines 313-322)
- Design system association: `design_system` field included in token set metadata

**Not yet implemented:**
- All requirements in this spec are fully implemented.

## Standards & References
- NL Design System community design tokens: https://nldesignsystem.nl/
- W3C Design Tokens community group specification: https://design-tokens.github.io/community-group/format/
- CSS Custom Properties specification: https://www.w3.org/TR/css-variables-1/
- Rijkshuisstijl (Dutch government house style): https://www.rijkshuisstijl.nl/
- Utrecht Design System `--utrecht-*` token namespace: https://nl-design-system.github.io/utrecht/
- OWASP Path Traversal prevention for token set ID validation
- WCAG 2.1 AA contrast requirements for token set color combinations
