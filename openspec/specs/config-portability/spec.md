# config-portability Specification

## Purpose
The whole theming configuration as one bundle that moves from test to acceptance to production: exported and imported from the admin page or with occ, validated as a whole before anything is applied, and carrying the planned switches, fonts and layout options with it.

## Requirements

### Requirement: Complete Configuration Bundle

The app MUST be able to serialize its COMPLETE configuration into a single JSON bundle with
envelope fields `format: "nldesign-config-bundle"`, `bundleVersion: 1`, `exportedAt` (ISO 8601),
and `app: {id, version}` (informational), containing ALL of: the active token set id
(`token_set`), the hide-slogan toggle, the show-menu-labels toggle, the per-app exclusion list
(`disabled_apps`), the full `custom-overrides.css` content, and every custom token set with its
metadata (id, name, description, theming, design system) and inline CSS content. The bundle MUST NOT contain:
operational counters (`theming_syncs_total` and similar telemetry), `installed_version`
(NC-managed), per-user preview state (session-scoped, see change `theme-preview-workflow`), or
Nextcloud core `theming` app values (owned by the theming app; the theming-sync dialog is the
supported path to re-apply them after import), or the server's declared environment (the
`thematiq.environment` system value, see capability `environment-marker`: it is the one value
that must differ between OTAP environments, and it lives in `config.php`, not in app config). Every future instance-wide nldesign configuration
value MUST be added to the bundle in the same change that introduces the value, with a
`bundleVersion` bump — a configuration value that exists but is not exported is a spec
violation, not an accepted gap.

@e2e exclude JSON bundle serialisation — the assertions are about envelope fields and which of the six configuration parts a serialised bundle contains, including that telemetry and platform-owned values are absent; that is a document's shape, not a rendered page; proven by tests/Unit/Service/ConfigBundleServiceTest.php.

#### Scenario: Export captures all six configuration parts

@e2e exclude a bundle export, not a page; proven by tests/Unit/Service/ConfigBundleServiceTest.php::testExportContainsAllSections

- GIVEN an instance with token set `amsterdam`, hide-slogan on, menu-labels off, two excluded
  apps, three token overrides, and one custom token set `custom-gemeente-x`
- WHEN the bundle is exported
- THEN the JSON MUST contain `config.tokenSet = "amsterdam"`, `config.hideSlogan = true`,
  `config.showMenuLabels = false`, `config.disabledApps` with both app ids,
  `customOverridesCss` equal to the current `custom-overrides.css` content, and one
  `customTokenSets` entry with the set's metadata and full CSS

#### Scenario: A custom set keeps its design system

@e2e exclude a bundle round trip, not a page; proven by tests/Unit/Service/ConfigBundleServiceTest.php::testACustomSetKeepsItsDesignSystemThroughARoundTrip

- GIVEN a custom token set saved off stock Nextcloud, on design system `none`
- WHEN the bundle is exported and imported again, as restoring a theme version does
- THEN the set MUST still be on design system `none`
- AND a design system the app does not ship MUST NOT be recorded

#### Scenario: A custom set keeps where it came from

@e2e exclude a bundle round trip, not a page; proven by tests/Unit/Service/ConfigBundleServiceTest.php::testAnOwnSetKeepsItsProvenanceAndSourceThroughExportAndImport and ::testAnOwnSetLinkedToASourceThisServerDoesNotHaveArrivesWithoutTheLink, and tests/Unit/Service/CustomTokenSetsBundleSectionTest.php

- GIVEN a custom token set installed from the theme gallery (`provenance`) and one imported from a multi-brand source (`source`)
- WHEN the bundle is exported and imported again
- THEN both sets MUST keep their `provenance` and `source`, and previewing that bundle MUST list no change
- AND a `provenance` field that does not match the gallery's own rules, or a `source` field that is not in the shape the app writes, MUST NOT be recorded
- AND a `source` naming a multi-brand source this server has no record of MUST NOT be recorded, since the records do not travel in the bundle and updating that source could only fail

#### Scenario: Telemetry and platform-owned values are excluded

@e2e exclude a bundle export, not a page; proven by tests/Unit/Service/ConfigBundleServiceTest.php::testExportLeavesOutTelemetryAndPlatformOwnedValues

- GIVEN `theming_syncs_total` is `7` and Nextcloud's `theming` app has a primary color set
- WHEN the bundle is exported
- THEN the bundle MUST NOT contain the sync counter, `installed_version`, any `preview_*` user
  value, or any `theming` app value

#### Scenario: The declared environment is not exported

@e2e exclude a bundle export, not a page; proven by tests/Unit/Service/ConfigBundleServiceTest.php::testExportNeverCarriesTheEnvironment

- GIVEN a server with `thematiq.environment` set to `test`
- WHEN an administrator exports the bundle with `occ thematiq:config:export`
- THEN the bundle MUST NOT contain the environment value or any key naming it

### Requirement: All-Or-Nothing Validated Import

Import MUST run in two phases via a single shared `ConfigBundleService` implementation. Phase 1
MUST validate every section using the EXISTING validators — the bundle envelope
(recognised `format` and `bundleVersion`), toggle types, the exclusion list shape, each custom
token set via `CustomTokenSetValidator::validateDeclarations()` and the custom-id namespace
check, the overrides CSS via the CSS parser and the editable-token whitelist, and the token set
id via `TokenSetService::isValidTokenSet()` OR membership of the bundle's own custom sets. Any
hard validation failure MUST abort the ENTIRE import with a per-section error listing and ZERO
writes — partial application is forbidden. Unknown-but-well-formed override variables are NOT
hard errors: they MUST be skipped and counted, matching the `token-import-export` semantics.
Phase 2 MUST apply all sections and report per-section results. Import MUST be idempotent:
applying the same bundle twice MUST yield identical configuration state, files included.

@e2e exclude all-or-nothing import semantics — "one invalid section blocks every section" and idempotent re-application are assertions that NOTHING changed, which a browser cannot distinguish from an import that silently did nothing; proven by tests/Unit/Service/ConfigBundleServiceTest.php.

#### Scenario: One invalid section blocks every section
@e2e exclude covered by tests/Unit/Service/ConfigBundleServiceTest.php::testImportInvalidCustomSetWritesNothingAndListsError (phpunit)

- GIVEN a bundle whose custom token set contains a forbidden declaration value
- AND whose other sections are valid
- WHEN the bundle is imported
- THEN NO app value, NO overrides file write, and NO custom-set file write MUST occur
- AND the result MUST list the failing section and the specific validator error

#### Scenario: Unknown override tokens are skipped, not fatal
@e2e exclude covered by tests/Unit/Service/ConfigBundleServiceTest.php::testUnknownOverrideTokensSkippedNotFatal (phpunit)

- GIVEN the bundle's `customOverridesCss` contains one editable token and one unknown variable
- WHEN the bundle is imported
- THEN the import MUST proceed, writing the editable token
- AND the per-section result MUST report the unknown variable as skipped

#### Scenario: Token set resolvable from within the bundle
@e2e exclude covered by tests/Unit/Service/ConfigBundleServiceTest.php::testTokenSetResolvableFromWithinBundle (phpunit)

- GIVEN a bundle with `config.tokenSet = "custom-gemeente-x"` and a `customTokenSets` entry with
  that id
- WHEN the bundle is imported on an instance that has never seen that custom set
- THEN validation MUST pass (the id resolves against the bundle's own custom sets)
- AND after apply, the custom set MUST exist and be the active token set

#### Scenario: Nonexistent token set is a hard error
@e2e exclude covered by tests/Unit/Service/ConfigBundleServiceTest.php::testNonexistentTokenSetIsHardError (phpunit)

- GIVEN a bundle with `config.tokenSet = "atlantis"` that is neither shipped nor in the bundle
- WHEN the bundle is imported
- THEN the whole import MUST be refused with an error naming the unresolvable token set

#### Scenario: Import is idempotent
@e2e exclude covered by tests/Unit/Service/ConfigBundleServiceTest.php::testImportIsIdempotent (phpunit)

- GIVEN a valid bundle applied once
- WHEN the identical bundle is applied again
- THEN the resulting app values, `custom-overrides.css` bytes, and custom-set files/manifest
  MUST be identical to the state after the first apply

### Requirement: occ Commands For OTAP Automation

The app MUST register two occ commands in `appinfo/info.xml` (`<commands>`):
`thematiq:config:export [file]` MUST write the bundle JSON to the given file, or stdout when
omitted, and exit 0. `thematiq:config:import <file> [--dry-run]` MUST read and validate the
bundle; with `--dry-run` it MUST perform phase 1 only, print the per-section results, write
nothing, and exit 0 when valid; without `--dry-run` it MUST apply and exit 0; on any hard
validation failure (or unreadable/undecodable file) it MUST print the full error listing and
exit non-zero. Both commands MUST reuse `ConfigBundleService` — no second serialization or
validation path.

@e2e exclude occ command surface — export to stdout and import from a file are CLI invocations for OTAP pipelines; there is no browser in that path; proven by tests/Unit/Service/ConfigBundleServiceTest.php.

#### Scenario: Export to stdout for pipeline use

@e2e exclude covered by tests/Unit/Command/ConfigExportTest.php::testPrintsTheBundleToStdout (phpunit)

- GIVEN an operator runs `occ thematiq:config:export` with no argument
- WHEN the command completes
- THEN the bundle JSON MUST be written to stdout with exit code 0 (usable in OTAP pipelines via
  redirection)

#### Scenario: Dry-run validates without writing

@e2e exclude covered by tests/Unit/Command/ConfigImportTest.php::testDryRunCallsServiceWithDryRunTrueAndExitsZero (phpunit)

- GIVEN a valid bundle file and a differing live configuration
- WHEN `occ thematiq:config:import bundle.json --dry-run` runs
- THEN it MUST print the sections that would change, exit 0, and change no configuration value
  or file

#### Scenario: Validation failure exits non-zero

@e2e exclude covered by tests/Unit/Command/ConfigImportTest.php::testValidationFailureExitsNonZeroWithErrorListing (phpunit)

- GIVEN a bundle file with a hard validation error
- WHEN `occ thematiq:config:import bundle.json` runs
- THEN it MUST exit non-zero, print every section error, and apply nothing (so an OTAP pipeline
  step fails loudly instead of half-configuring production)

### Requirement: Admin UI Bundle Endpoints

The app MUST expose the bundle over HTTP for the settings panel via a dedicated controller with
`#[AuthorizedAdminSetting(OCA\Thematiq\Settings\Admin::class)]` on every method:
`GET /settings/config/export` MUST return the bundle as an attachment named
`nldesign-config.json` with Content-Type `application/json`; `POST /settings/config/import` MUST
accept a multipart upload (256 KB cap, HTTP 413 beyond), run the same two-phase import, and
return the per-section result as JSON — HTTP 400 with the error listing on validation failure.
With the form field `dryRun=1` it MUST run phase 1 only and answer with what applying would change
(see "The Panel Previews An Upload Before It Applies").

@e2e exclude endpoint response assertions — Content-Disposition on the download, the multipart upload and the HTTP 400 error listing are network-layer facts requiring request interception, not DOM; proven by tests/Unit/Controller/ConfigBundleControllerTest.php. The panel's own download and upload controls are covered by the admin-settings spec.

#### Scenario: Bundle download

@e2e exclude covered by tests/Unit/Controller/ConfigBundleControllerTest.php::testExportReturnsAttachmentWithBundleBody (phpunit)

- GIVEN an admin clicks Download in the Configuration block
- WHEN `GET /settings/config/export` responds
- THEN the response MUST carry Content-Disposition `attachment; filename="nldesign-config.json"`
  and the exact `export()` bundle as body

#### Scenario: Upload of an invalid bundle reports and refuses

@e2e exclude covered by tests/Unit/Controller/ConfigBundleControllerTest.php::testImportValidationFailureReturns400WithErrorsAndLogsNothing (phpunit)

- GIVEN an admin uploads a bundle with a hard validation error
- WHEN `POST /settings/config/import` responds
- THEN the status MUST be 400 with the per-section error listing in the JSON body
- AND no configuration MUST have changed

#### Scenario: Endpoints are admin-only
@e2e exclude covered by tests/Unit/Controller/ConfigBundleControllerTest.php::testBothEndpointsAreAdminOnly (phpunit: both actions carry the authorized-admin-setting attribute and neither is public or open to ordinary users; Nextcloud's own framework does the rejection)

- GIVEN an unauthenticated caller or a non-admin user
- WHEN either `/settings/config/*` endpoint is called
- THEN the request MUST be rejected and nothing MUST be exported or applied

### Requirement: Planned switches travel in the bundle

The bundle MUST carry the planned switches as `config.scheduledSwitches`, with their token set, start, end and core sync option, and the change that adds them MUST bump `bundleVersion`. Import MUST validate every planned switch in phase 1 (token set exists in the bundle or on the target, windows do not overlap, times parse) and MUST write nothing when one fails. Runtime state (`revertTo`, `failed`) MUST NOT be exported.

#### Scenario: A campaign prepared on acceptance goes to production

@e2e exclude needs two servers and a bundle moved between them; proven by tests/Unit/Service/ConfigBundleServiceTest.php::testExportCarriesPlannedSwitchesWithoutRuntimeState and ::testAPlannedSwitchToABundledCustomSetIsImported

- GIVEN an acceptance server with a planned switch to `koningsdag-oranje` and that custom set uploaded
- WHEN an administrator exports the bundle there and imports it on production
- THEN production MUST list the same planned switch
- AND production MUST hold the custom set it names

#### Scenario: An overlapping plan blocks the whole import

@e2e exclude occ, not a page; proven by tests/Unit/Service/ConfigBundleServiceTest.php::testOverlappingPlannedSwitchesBlockTheWholeImport

- GIVEN a bundle whose planned switches overlap
- WHEN an administrator imports it with `occ thematiq:config:import`
- THEN the command MUST exit non-zero, name the overlap and write nothing

### Requirement: A package import applies fonts

When the import source is a branding package, the `customFonts` section MUST be applied: every font file MUST pass the existing font validator and be stored through `FontService` with its role. A `customFonts` entry without a matching file in the package MUST be a hard validation error, so no manifest entry points at a missing file. When the source is a bare bundle file, font metadata MUST stay informational, as before.

#### Scenario: A package with a missing font file is refused whole

@e2e exclude occ, not a page; proven by tests/Unit/Service/BrandingPackageServiceTest.php::testMissingFontFileRefusesThePackageWhole

- GIVEN a package whose bundle names the font `custom-corporate` but has no `fonts/custom-corporate.woff2`
- WHEN an operator runs `occ thematiq:config:import` on it
- THEN the command MUST exit non-zero, name the missing file and write nothing

#### Scenario: A bare bundle keeps its old font behaviour

@e2e exclude upload result text; proven by tests/Unit/Service/BrandingPackageServiceTest.php::testBareBundleFileIsNotAPackage and the unchanged ConfigBundleService font note

- GIVEN a bundle file uploaded on Settings > Administration > Theming with two fonts in its metadata
- WHEN the import completes
- THEN no font MUST be added or removed
- AND the import result MUST state that fonts in a bare bundle are informational

### Requirement: The Layout Options Travel In The Bundle
The bundle MUST carry the six layout choices under `config.layoutOptions` (`workplaceLayout`,
`brandStripe`, `navigationWidth`, `navigationActiveStyle`, `brandStripePlacement`,
`loginWatermark`), each as the string the administrator stored, the empty "follow the theme"
included, and this change MUST bump `bundleVersion` to 4. Import MUST validate each against what
its option accepts in phase 1 and write nothing when one fails, naming the key. A bundle without
the section, or without one of its keys, MUST import that option as "follow the theme".

#### Scenario: The layout choices survive a round trip
@e2e exclude JSON bundle round trip, not a page; proven by tests/Unit/Service/ConfigBundleServiceTest.php
- GIVEN an instance with the light layout, the stripe off, a 264px navigation, the soft entry, the `login` placement and the watermark left to the theme
- WHEN the bundle is exported, the instance reset and the bundle imported
- THEN each choice MUST be stored as it was, the empty watermark choice included

#### Scenario: A bundle from before the options travelled imports as follow
@e2e exclude JSON bundle round trip, not a page; proven by tests/Unit/Service/ConfigBundleServiceTest.php
- GIVEN a version 3 bundle without `config.layoutOptions` and an instance that stored the light layout
- WHEN it is imported
- THEN the layout MUST follow the theme again

#### Scenario: A value an option refuses blocks the import
@e2e exclude JSON bundle round trip, not a page; proven by tests/Unit/Service/ConfigBundleServiceTest.php
- GIVEN a bundle with `config.layoutOptions.navigationWidth = "9000"`
- WHEN it is imported
- THEN the import MUST be invalid, the error MUST name `config.layoutOptions.navigationWidth` and nothing MUST be written

### Requirement: The Panel Previews An Upload Before It Applies
Uploading a bundle on Theming › Configuration bundle MUST NOT apply it at once. The panel MUST first
post the file to `POST /settings/config/import` with the form field `dryRun=1`; that request MUST
run phase 1 only, write no configuration value or file, log no audit entry and keep no version, and
answer HTTP 200 with `{applied: false, dryRun: true, sections, changes}`. `changes` MUST list, in
order, each section that applying would change compared with this server: the token set as
`{section: "tokenSet", from: {id, name}, to: {id, name}}`, and every other section as
`{section, added, changed, removed}` counts (`toggles`, `layoutOptions`, `disabledApps`,
`emailFooter`, `customOverridesCss`, `customTokenSets`, `scheduledSwitches`, `ownTokens`,
`tokenDeprecations`, `assistantMark`, `documentStyle`, `appBrands`, `appMenu`). A section that stays
as it is, or that the bundle leaves alone, MUST NOT be listed; own sets are only added or replaced,
so they never count as removed, and an own set counts as changed when any field of its stored entry
(name, theming, design system, …) or any of its declarations differs. The administrator's own dark
override values travel in `customOverridesCss`: import MUST write them back, and the preview MUST
count overrides per token, so a token whose light value, own dark value or both are added, changed
or removed counts once. A `dryRun` value other than empty, `0`, `false`,
`1` or `true` MUST be refused with HTTP 400. The panel MUST show these as one plain line per section in a
dialog of its own (`js/dialogs/bundle-preview-dialog.js`, drawn in the admin dialog frame) with
Cancel and Apply. Apply MUST post the same file contents that were previewed, without asking for the
file again, and then apply and reload as before; while it is in flight Escape and the close button
MUST NOT close the dialog. Cancel MUST apply nothing. When `changes` is empty
the dialog MUST say that nothing would change and offer only Close. A file the dry run refuses, or one
larger than 256 KB (refused before it is sent), MUST show the reason under the card, as a refused
import does, without a dialog.

#### Scenario: The panel shows what an upload would change
@e2e exclude covered by tests/vitest/admin-bundle-preview.spec.js::shows what the file would change, per section, before applying anything (vitest) and tests/Unit/Controller/ConfigBundleControllerTest.php::testImportDryRunAnswersWithTheChangesAndLogsNothing (phpunit)
- GIVEN an instance on `Nextcloud (Base)` and a bundle with `Gemeente Zuiddrecht`, four layout choices that differ and three more token overrides
- WHEN the administrator uploads it
- THEN a dialog MUST list "Token set: Nextcloud (Base) → Gemeente Zuiddrecht", "Layout: 4 options change" and "Token overrides: 3 added"
- AND nothing MUST have been written or logged yet

#### Scenario: Cancel applies nothing
@e2e exclude covered by tests/vitest/admin-bundle-preview.spec.js::applies nothing on Cancel and gives focus back to the upload button (vitest)
- GIVEN the preview dialog of an uploaded bundle
- WHEN the administrator chooses Cancel
- THEN the dialog MUST close and no import request MUST be sent

#### Scenario: Apply imports the previewed file once
@e2e exclude covered by tests/vitest/admin-bundle-preview.spec.js::posts the previewed contents once on Apply and reloads as before (vitest) and tests/vitest/admin-bundle-preview.spec.js::ignores Escape while Apply is in flight, then reloads as before (vitest)
- GIVEN the preview dialog of an uploaded bundle
- WHEN the administrator chooses Apply
- THEN the panel MUST post the previewed contents once without `dryRun`, show the success line and reload
- AND Escape MUST NOT close the dialog until the answer is in

#### Scenario: An own set whose colour differs is a change
@e2e exclude JSON bundle dry run, not a page; proven by tests/Unit/Service/ConfigBundleServiceTest.php::testADryRunCountsAnOwnSetWhoseThemingOrDesignSystemDiffers
- GIVEN a bundle that differs from this server only in an own set's `theming.primary_color`, or only in its `design_system`
- WHEN it is previewed
- THEN the preview MUST list "Own token sets: 1 changed" and offer Apply

#### Scenario: An own dark override value survives the import
@e2e exclude JSON bundle round trip, not a page; proven by tests/Unit/Service/ConfigBundleServiceTest.php::testAnOwnDarkOverrideValueSurvivesExportAndImport, ::testADryRunCountsAChangedDarkOverrideValue and ::testADryRunCountsAnOverrideOnceWithItsDarkValue
- GIVEN an administrator's own dark value for an overridden colour
- WHEN the bundle is exported and imported
- THEN the same dark value MUST be stored, and a bundle with another dark value MUST preview as one changed token override
- AND a bundle with one new override that has its own dark value MUST preview as one added token override

#### Scenario: A bundle that changes nothing says so
@e2e exclude covered by tests/vitest/admin-bundle-preview.spec.js::says so and offers only Close when nothing would change (vitest)
- GIVEN the bundle this server exported, unchanged
- WHEN the administrator uploads it
- THEN the dialog MUST say that nothing would change and offer only Close

#### Scenario: An invalid file is refused without a dialog
@e2e exclude covered by tests/vitest/admin-bundle-preview.spec.js::shows why an invalid file is refused, without a dialog (vitest)
- GIVEN a file that is not valid JSON
- WHEN the administrator uploads it
- THEN the card MUST show "Import failed — nothing was applied:" with the reason and no dialog MUST open
