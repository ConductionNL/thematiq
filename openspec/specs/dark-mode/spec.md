# dark-mode Specification

## Purpose
A dark variant of every house style: dark colours derived from the light palette and checked against WCAG, hand-written dark values that win over derived ones, generated dark files injected under Nextcloud's dark scopes, and an admin switch to turn dark variants on or off.

## Requirements

### Requirement: Dark Palette Derivation

The app MUST provide a `DarkPaletteService` that derives a dark palette from a token set's
effective light `--nldesign-*` color declarations (the set's declarations merged over the
design-system defaults). Derivation MUST preserve each color's hue, MUST invert its lightness
scale (background-class tokens land dark, text-class tokens land light, using the token's
`TokenRegistry` category), MAY reduce saturation on background-class tokens only, and MUST leave
non-color tokens (sizes, radii, fonts, urls) out of the dark output so they inherit from the
light layer. Values `ContrastService::parseColor()` cannot parse MUST be skipped, not guessed.

@e2e exclude colour-derivation arithmetic — hue preservation, per-class lightness inversion, non-colour pass-through and unparseable-value skipping are assertions about computed values, not about anything a page renders; proven by tests/Unit/Service/DarkPaletteServiceTest.php (testHuePreservedForBackgroundToken, testLightBackgroundDerivesToDarkLightness, testDarkTextDerivesToLightLightness, testNonColorTokensPassThroughUntouched, testUnparseableValuesAreSkipped, testRgbCompanionsMatchDerivedBase).

#### Scenario: Hue is preserved
@e2e exclude covered by tests/Unit/Service/DarkPaletteServiceTest.php::testHuePreservedForBackgroundToken (phpunit)

- GIVEN the `rijkshuisstijl` set with `--nldesign-color-primary: #154273`
- WHEN `DarkPaletteService` derives the dark palette
- THEN every derived color token MUST keep its source hue within 2 degrees
- AND `--nldesign-color-primary` MUST remain recognisably the organisation's blue

#### Scenario: Lightness scale is inverted per token class
@e2e exclude covered by tests/Unit/Service/DarkPaletteServiceTest.php::testLightBackgroundDerivesToDarkLightness and ::testDarkTextDerivesToLightLightness (phpunit)

- GIVEN a light background token with HSL lightness ≥ 0.9 and a text token with lightness ≤ 0.3
- WHEN the dark palette is derived
- THEN the background-class token MUST resolve to a dark value (lightness ≤ 0.20)
- AND the text-class token MUST resolve to a light value (lightness between 0.62 and 0.92)

#### Scenario: Non-color tokens pass through untouched
@e2e exclude covered by tests/Unit/Service/DarkPaletteServiceTest.php::testNonColorTokensPassThroughUntouched (phpunit)

- GIVEN a token set that defines `--nldesign-size-lint: 48px` and `--nldesign-font-family`
- WHEN the dark palette is derived
- THEN neither token MUST appear in the dark output
- AND both MUST keep their light-layer values at render time via normal inheritance

#### Scenario: Unparseable values are skipped
@e2e exclude covered by tests/Unit/Service/DarkPaletteServiceTest.php::testUnparseableValuesAreSkipped (phpunit)

- GIVEN a token whose value is a gradient or a `var()` chain that `parseColor()` returns null for
- WHEN the dark palette is derived
- THEN that token MUST NOT appear in the dark output
- AND no exception MUST be thrown

### Requirement: WCAG Verification Loop

Every generated dark palette MUST pass the app's `ContrastService` pair checks at WCAG AA 4.5:1
before it is written. For each failing derived pair the service MUST adjust the foreground
lightness away from the background (bounded iteration) and, if still failing, snap the foreground
to a guaranteed-passing near-white or near-black value while logging a warning. Hand-authored
dark declarations (see the override requirement) MUST NOT be rewritten by the loop — failures
there MUST produce warnings only.

@e2e exclude contrast-ratio verification — WCAG ratios are computed against token pairs during generation; a browser can photograph the result but cannot assert the loop repaired a pathological pair or warned instead of silently changing a hand-authored one; proven by tests/Unit/Service/DarkPaletteServiceTest.php (testPathologicalPairIsRepairedToPassing, testHandAuthoredFailurePreservedAndWarned, testPassingPairProducesNoWarnings, testBrandPrimaryExceptionKeepsRecognisableBlue, testFailingBrandPrimaryIsNotExempted, testRealShippedSetsPassContrastAfterGeneration).

#### Scenario: Derived output is AA-clean by construction
@e2e exclude contrast arithmetic over generated declarations, nothing a page renders; covered by tests/Unit/Service/DarkPaletteServiceTest.php::testRealShippedSetsPassContrastAfterGeneration (phpunit, every shipped set's evaluable pairs reach their threshold)

- GIVEN any shipped token set eligible for derivation
- WHEN its dark variant is generated
- THEN every evaluable `ContrastService` pair in the generated declarations MUST have a contrast
  ratio of at least 4.5:1

#### Scenario: Failing derived pair is repaired
@e2e exclude covered by tests/Unit/Service/DarkPaletteServiceTest.php::testPathologicalPairIsRepairedToPassing (phpunit)

- GIVEN a derivation candidate where `--nldesign-color-primary-text` on
  `--nldesign-color-primary` measures below 4.5:1
- WHEN the verification loop runs
- THEN the foreground lightness MUST be adjusted until the pair passes
- AND if bounded iteration cannot repair it, the foreground MUST be snapped to a passing
  near-white (`#EBEBEB`) or near-black (`#111111`) value
- AND a warning MUST be logged naming the pair and the snap

#### Scenario: Hand-authored failure warns but stands
@e2e exclude covered by tests/Unit/Service/DarkPaletteServiceTest.php::testHandAuthoredFailurePreservedAndWarned (phpunit)

- GIVEN a token set whose hand-authored dark block declares a pair measuring 3.2:1
- WHEN the dark variant is generated
- THEN the hand-authored values MUST be emitted unchanged
- AND the generation output MUST contain a contrast warning for that pair

### Requirement: Error Labels Read on the Error Fill

The error chip (`NcChip variant="error"`) and the error button (`NcButton type="error"`) paint
their label on `--color-error`. `css/error-contrast.css` MUST paint both labels from
`--nldesign-component-button-error-color`, falling back to white, and MUST NOT pin a literal
colour on either. Every generated dark variant MUST declare that token whenever the fill its
design system paints is a token the variant derives (`--nldesign-color-error` for nldesign,
`--summer-color-error` for summer-breeze): pure white or pure black, whichever reads better on the
derived fill, and at least 4.5:1. A label the set authors in its own dark block MUST NOT be
rewritten. The lasuite system paints the red of its own ramp, which no dark variant changes, so
its variants leave the token out and the white fallback applies. The hand-written high-contrast
variant declares its own label at 7:1.

@e2e exclude computed over the shipped stylesheets: no shipped page shows an error chip on demand; proven by tests/vitest/errorLabelContrast.spec.js (both labels resolved through each shipped set's real cascade, light and both dark scopes), tests/Unit/Service/ShippedDarkContrastTest.php (testTheErrorLabelReadsOnTheErrorFill) and tests/Unit/Service/DarkPaletteServiceTest.php (testGenerateForSetGivesTheErrorLabelAReadableColour, testGenerateForSetKeepsAReadableHandAuthoredErrorLabel).

#### Scenario: The error chip label reads in light and dark
@e2e exclude covered by tests/vitest/errorLabelContrast.spec.js (vitest: "reaches 4.5:1 for every shipped set in the ${envName}" runs for the light theme, the system dark preference and the explicit dark theme, for the chip and the button label) and tests/Unit/Service/ShippedDarkContrastTest.php::testTheErrorLabelReadsOnTheErrorFill (phpunit)

- GIVEN any shipped token set and its dark variant
- WHEN its stylesheets resolve in the light theme, under a dark system preference, and under an
  explicit dark theme
- THEN the error chip label and the error button label MUST each reach 4.5:1 on `--color-error`

#### Scenario: The generator picks the label that reads
@e2e exclude covered by tests/Unit/Service/DarkPaletteServiceTest.php::testGenerateForSetGivesTheErrorLabelAReadableColour (phpunit)

- GIVEN a set whose light error red is `#d70d0d`, derived in dark to `#e72e2e`
- WHEN its dark variant is generated
- THEN `--nldesign-component-button-error-color` MUST be declared at 4.5:1 or more on the derived
  red (white reaches 4.35:1 there and near-black `#111111` 4.34:1, so it is pure black)

#### Scenario: A hand-authored error label stands
@e2e exclude covered by tests/Unit/Service/DarkPaletteServiceTest.php::testGenerateForSetKeepsAReadableHandAuthoredErrorLabel (phpunit)

- GIVEN a set whose dark block declares `--nldesign-component-button-error-color`
- WHEN its dark variant is generated
- THEN that value MUST be emitted unchanged

### Requirement: Hand-Authored Dark Overrides Win

The generator MUST honour hand-authored dark overrides: a token set CSS file MAY contain a
top-level `@media (prefers-color-scheme: dark) { :root { … } }`
block, and any `--nldesign-*` declaration found in that block MUST replace the algorithmically
derived value for the same token in the generated dark variant. The parser MUST return an empty
override set (never error) for sets without such a block or with malformed CSS.

@e2e exclude generation-time precedence — whether a hand-authored override wins over a derived value is decided before any CSS is served, and a malformed override block degrading to "no overrides" is indistinguishable in the browser from having none; proven by tests/Unit/Service/DarkPaletteServiceTest.php (testGenerateForSetHandAuthoredOverrideWins, testHandAuthoredFailurePreservedAndWarned).

#### Scenario: Override replaces derived value
@e2e exclude covered by tests/Unit/Service/DarkPaletteServiceTest.php::testGenerateForSetHandAuthoredOverrideWins (phpunit)

- GIVEN `css/tokens/example.css` contains a dark block declaring `--nldesign-color-primary: #4844AD`
- WHEN the dark variant for `example` is generated
- THEN the generated file MUST contain `--nldesign-color-primary: #4844AD`
- AND the derived value for that token MUST be discarded

#### Scenario: Set without a dark block derives everything
@e2e exclude covered by tests/Unit/Service/DarkPaletteServiceTest.php::testASetWithoutADarkBlockDerivesEveryDarkColour (phpunit)

- GIVEN a token set file with no `@media (prefers-color-scheme: dark)` block
- WHEN its dark variant is generated
- THEN all dark color values MUST come from the derivation algorithm

### Requirement: Generated Dark Variant Files

Dark variants MUST be materialised as static files `css/tokens/dark/<set>.css` at build,
install, or upgrade time — never derived per request. Generation MUST be available as an occ
command (`thematiq:generate-dark-variants`, with `--set` and `--force` options) and as an
`IRepairStep` that regenerates missing or stale files and logs-and-skips when the target
directory is not writable. Each generated file MUST carry a header comment with the generator
version and a hash of the source token set so freshness can be checked. Generation MUST skip
token sets whose `design_system` is `none` or `high-contrast`. A `high-contrast` set's dark variant
is hand-written instead (see the high-contrast-token-set spec, "Dark Variant at AAA"), because the
derivation repairs pairs to AA 4.5:1 and that set promises AAA; generation MUST NOT write, rewrite or
delete it, and the injection loads it like any other `css/tokens/dark/<set>.css`. Dark variants for
custom uploaded sets MUST be generated at upload time and removed when the custom set is deleted.

@e2e exclude occ command and file lifecycle — these scenarios assert what an `occ` invocation writes to css/tokens/, its exit code, its idempotency without --force and its deletion behaviour; none of that is reachable from a browser session; proven by tests/Unit/Command/GenerateDarkVariantsTest.php (testSetOptionWritesOnlyThatFile, testFullRunSkipsIneligibleSetsWithZeroExitCode, testSecondRunWithoutForceSkipsFreshFile, testForceRewritesFreshFile) and tests/Unit/Service/DarkPaletteServiceTest.php (testGenerateAndWriteIsIdempotentWithoutForce, testGenerateAndWriteForceRewrites, testDeleteDarkVariant, testDiscoverAllSetIds).

#### Scenario: occ command generates a variant
@e2e exclude covered by tests/Unit/Command/GenerateDarkVariantsTest.php::testSetOptionWritesOnlyThatFile (phpunit)

- GIVEN the `amsterdam` token set exists
- WHEN `occ thematiq:generate-dark-variants --set=amsterdam` runs
- THEN `css/tokens/dark/amsterdam.css` MUST be written
- AND the output MUST list the set and any contrast warnings

#### Scenario: Fresh files are skipped without --force
@e2e exclude covered by tests/Unit/Command/GenerateDarkVariantsTest.php::testSecondRunWithoutForceSkipsFreshFile (phpunit)

- GIVEN `css/tokens/dark/amsterdam.css` exists with a header hash matching the current
  `css/tokens/amsterdam.css`
- WHEN the command runs without `--force`
- THEN the file MUST NOT be rewritten
- AND with `--force` it MUST be rewritten

#### Scenario: Ineligible sets are skipped
@e2e exclude covered by tests/Unit/Command/GenerateDarkVariantsTest.php::testFullRunSkipsIneligibleSetsWithZeroExitCode (phpunit)

- GIVEN the `nextcloud` set (`design_system: "none"`) and the high-contrast set
- WHEN generation runs over all sets
- THEN no `css/tokens/dark/nextcloud.css` MUST be produced
- AND generation MUST NOT produce, rewrite or delete a dark variant for sets with
  `design_system: "high-contrast"` (their shipped dark variant is hand-written)
- AND the command exit code MUST remain zero (skips are not failures)

#### Scenario: Repair step degrades gracefully on read-only app dir
@e2e exclude covered in part by tests/Unit/Migration/GenerateDarkVariantsRepairStepTest.php::testRunWarnsWhenNotWritable (phpunit: a not-writable result logs one warning and the step completes without an info line); that theming keeps working light-only for a set without a dark file is not asserted

- GIVEN the app directory is not writable
- WHEN the repair step runs during upgrade
- THEN it MUST log a warning and complete without error
- AND theming MUST continue to work light-only for sets missing a dark file

#### Scenario: Custom set upload produces a dark variant
@e2e exclude covered in part by tests/Unit/Service/RuntimeFile/RuntimeFileWiringTest.php::testAnUploadedSetGetsItsDarkVariantInTheStore (phpunit: an uploaded custom set gets its dark file, stamped with the generator version, in the runtime store and not in the app directory); that the upload itself triggers it and that deleting the set deletes the variant are not asserted there

- GIVEN an admin uploads a custom token set `custom-voorbeeld`
- WHEN the upload is persisted
- THEN `css/tokens/dark/custom-voorbeeld.css` MUST be generated in the same operation
- AND deleting the custom set MUST also delete its dark variant

### Requirement: Dark Scope Selectors

Generated dark variant files MUST scope all declarations under BOTH activation paths verified in
the NC 34 theming contract: (1) a `@media (prefers-color-scheme: dark)` block whose inner
selector is `body` excluding any explicit theme choice
(`body:not([data-theme-light]):not([data-theme-dark]):not([data-theme-light-highcontrast]):not([data-theme-dark-highcontrast])`),
covering the auto ("System default") theme and anonymous pages; and (2) an unconditional
`body[data-theme-dark], body[data-themes*=dark]` block covering an explicit dark choice.
Each block MUST also apply on `:root` under the same condition, read from `body` through
`:has()` and wrapped in `:is()` so a browser without `:has()` keeps the `body` scope:
`:root:is(:not(:has(> body:is([data-theme-light], [data-theme-dark], [data-theme-light-highcontrast], [data-theme-dark-highcontrast]))))`
inside the media block and `:root:is(:has(> body[data-theme-dark]), :has(> body[data-themes*=dark]))`
beside the explicit one. An alias declared on `:root` (the public bridge's component roles)
resolves there, so a value declared on `body` alone never reaches it.
Declarations MUST NOT use `!important` and MUST NOT restyle a page whose body carries
`data-theme-light`.

#### Scenario: Auto theme follows a dark OS
@e2e exclude covered by tests/vitest/darkScopeSelectors.spec.js::applies the media block to the System default theme on a dark OS (vitest: the generated dark file's selectors are matched against the body attributes), and by tests/vitest/darkVariantScopes.spec.js (OS block scope, every dark variant) (vitest: the same scope for every dark variant's generated stylesheet)

- GIVEN a user on the "System default" theme (body has `data-theme-default`, no explicit choice)
- AND the OS reports `prefers-color-scheme: dark`
- WHEN the page renders with a generated dark variant loaded
- THEN the media-scoped block MUST apply and nldesign surfaces MUST render dark

#### Scenario: Explicit light choice on a dark OS stays light
@e2e exclude covered by tests/vitest/darkScopeSelectors.spec.js::applies neither block to an explicit light choice (vitest: the generated dark file's selectors are matched against the body attributes), and by tests/vitest/darkVariantScopes.spec.js (OS block scope, every dark variant) (vitest: the same scope for every dark variant's generated stylesheet)

- GIVEN a user who explicitly enabled the Light theme (body carries `data-theme-light`)
- AND the OS reports `prefers-color-scheme: dark`
- WHEN the page renders
- THEN neither dark block MUST apply, on `body` or on `:root`
- AND all nldesign surfaces MUST render with the light palette

#### Scenario: Explicit dark choice on a light OS renders dark
@e2e exclude covered by tests/vitest/darkScopeSelectors.spec.js::applies the explicit block to an explicit dark choice and keeps the media block off it (vitest: the generated dark file's selectors are matched against the body attributes), and by tests/vitest/darkVariantScopes.spec.js (explicit dark block, every dark variant) (vitest: the same scope for every dark variant's generated stylesheet)

- GIVEN a user who explicitly enabled the Dark theme (body carries `data-theme-dark` and
  `data-themes` containing `dark`)
- AND the OS reports `prefers-color-scheme: light`
- WHEN the page renders
- THEN the `body[data-theme-dark]` block MUST apply and nldesign surfaces MUST render dark

#### Scenario: Anonymous login page follows the OS
@e2e exclude covered by tests/vitest/darkScopeSelectors.spec.js::applies the media block to an anonymous page with no theme attributes (vitest: the generated dark file's selectors are matched against the body attributes), and by tests/vitest/darkVariantScopes.spec.js (OS block scope, every dark variant) (vitest: the same scope for every dark variant's generated stylesheet)

- GIVEN an anonymous user on the login page (body has no `data-theme-*` attributes and an empty
  `data-themes`)
- AND the OS reports dark
- WHEN the page renders
- THEN the media-scoped block MUST apply (the `:not()` exclusions all match)

#### Scenario: A public portal's roles follow the dark set
@e2e exclude The page belongs to portaliq: its `tests/site-dark-surfaces.spec.mjs` renders it dark; the selector shape is pinned by tests/Unit/Service/DarkPaletteServiceTest.php (testRenderDarkCssSelectorShape)
- GIVEN a page that links `public-bridge.css`, a set and its dark variant, with no `data-theme-*` on its body
- AND the visitor prefers dark
- WHEN the page renders
- THEN `--utrecht-document-background-color` on `:root` MUST resolve to the set's dark background

### Requirement: Dark Variant Injection

`Application::injectThemeCSS()` MUST load `tokens/dark/<activeSet>` via `\OCP\Util::addStyle()`
immediately after `tokens/<activeSet>` and before the custom-overrides layer, but only when ALL
of: the active design system is not `none`, the `dark_variants` app config is enabled, and the
generated file exists. A missing file MUST simply not load (no error).

#### Scenario: Dark stylesheet loads in order

@e2e tests/e2e/spec-coverage/dark-mode-scope.spec.ts
- GIVEN the active set is `amsterdam` with `dark_variants` enabled and a generated dark file
- WHEN `injectThemeCSS()` runs
- THEN `tokens/dark/amsterdam` MUST be added directly after `tokens/amsterdam`
- AND before `custom-overrides`

#### Scenario: Missing dark file degrades silently
@e2e exclude covered by tests/Unit/Service/TokenSetChainTest.php::testSetWithoutParentIsUnchanged (phpunit)

- GIVEN a token set without a generated dark variant
- WHEN `injectThemeCSS()` runs
- THEN no dark stylesheet MUST be added
- AND no error MUST be logged at error level

### Requirement: Admin Dark Variants Toggle

The app MUST provide an instance-wide admin toggle for dark variants, stored as the `nldesign`
app config `dark_variants` (default enabled, `'1'`), exposed as a checkbox in the admin panel
and as admin-only endpoints `GET/POST /settings/dark-variants` guarded by
`@AuthorizedAdminSetting(settings=OCA\Thematiq\Settings\Admin)`. Disabling MUST stop dark
variant stylesheets from loading without deleting generated files.

#### Scenario: Toggle disables dark variants
@e2e exclude covered by tests/Unit/Service/CssInjectionServiceTest.php::testTurningDarkVariantsOffLoadsNoDarkFile (phpunit)

- GIVEN an admin POSTs `dark_variants=0` to `/settings/dark-variants`
- WHEN any page renders afterwards
- THEN no `tokens/dark/*` stylesheet MUST be present in the page head
- AND the generated files MUST remain on disk

#### Scenario: Default is enabled
@e2e exclude covered by tests/Unit/Service/TokenSetChainTest.php::testLayersAreEmittedParentFirst (phpunit)

- GIVEN a fresh install with no `dark_variants` config value
- WHEN `injectThemeCSS()` runs for a set with a generated dark file
- THEN the dark variant MUST load

#### Scenario: Non-admin access denied
@e2e exclude covered in part by tests/Unit/Controller/SettingsControllerDarkVariantsTest.php::testBothEndpointsCarryAuthorizedAdminSetting (phpunit: both dark-variants endpoints carry the admin-settings attribute that Nextcloud enforces before the method runs); the rejected request itself is not exercised

- GIVEN a non-admin authenticated user
- WHEN `POST /settings/dark-variants` is called
- THEN the request MUST be rejected by the admin-settings authorization

### Requirement: User Theme Choice Is Never Enforced

The app MUST NOT read, set, or recommend the `enforce_theme` system config, MUST NOT modify any
user's `enabled-themes` preference, and MUST NOT ship CSS that imposes dark styling on a body
carrying an explicit light choice. Dark variants exclusively FOLLOW the theme state Nextcloud
already established (user choice or OS preference).

#### Scenario: No enforce_theme usage in the codebase
@e2e exclude A search of the source, no page involved: vitest tests/vitest/noEnforceTheme.spec.js (has no enforce_theme or setEnabledThemes in its source)

- GIVEN the implemented change
- WHEN the app source is searched for `enforce_theme` and `setEnabledThemes`
- THEN there MUST be zero occurrences outside documentation

#### Scenario: OS switch flips theme live without app involvement

@e2e tests/e2e/spec-coverage/dark-mode-scope.spec.ts
- GIVEN a user on the auto theme with the app's dark variant loaded
- WHEN the OS toggles from light to dark
- THEN the rendered palette MUST switch via the CSS media query alone
- AND no nldesign PHP or JS code MUST run to effect the switch

### Requirement: Shipped Dark Logo Variants

A shipped token set whose `theming.logo_dark` is set MUST have that file under `img/logos/`, and the set's committed dark stylesheet `css/tokens/dark/{id}.css` MUST override `--nldesign-logo-url` with it. Every fill colour in a shipped dark logo MUST reach 3:1 against the dark background `#141414` (WCAG 1.4.11). The Epe set MUST ship one, because its light logo draws its letters in near black on a transparent background.

#### Scenario: A user in dark mode sees the Epe logo in light ink
@e2e exclude the served file and the swap are read from the dark sheet and the manifest, the absolute served url is proven in phpunit tests/Unit/Service/CssInjectionServiceTest.php::testADarkLogoLayerFollowsTheDarkVariant; vitest tests/vitest/epeDarkLogo.spec.js::Scenario: A user in dark mode sees the Epe logo in light ink, both dark scopes set --nldesign-logo-url to epe-dark.svg and the file ships

- GIVEN the Epe token set is active and dark variants are enabled
- WHEN a user whose system is in dark mode opens any page
- THEN the dark stylesheet for Epe MUST set `--nldesign-logo-url` to `img/logos/epe-dark.svg`
- AND that file MUST be served with status 200

### Requirement: Editor overrides apply the same way for every dark user

`custom-overrides.css` MUST carry, next to its `:root` block of light values, the two dark scopes
of the generated dark stylesheets: a `prefers-color-scheme: dark` block on
`body:not([data-theme-light]):not([data-theme-dark]):not([data-theme-light-highcontrast]):not([data-theme-dark-highcontrast])`,
and a `body[data-theme-dark], body[data-themes*=dark]` block. Every colour override MUST have a
declaration in both dark scopes: the administrator's dark value, or the derived one. A user who
follows a dark system setting and a user who chose the dark theme MUST see the same colour.

#### Scenario: Both kinds of dark user see the same override
@e2e tests/e2e/spec-coverage/dark-mode-overrides.spec.ts
- GIVEN the administrator saved "Primary color" `#154273` with dark value `#8fb8e6`
- WHEN one user on "System default" with a dark operating system loads Files
- AND another user who chose the dark theme loads Files
- THEN both MUST see `#8fb8e6` as the primary colour

#### Scenario: A light theme user is not affected by dark values
@e2e tests/e2e/spec-coverage/dark-mode-overrides.spec.ts
- GIVEN the same overrides
- WHEN a user who chose the light theme loads Files on a dark operating system
- THEN the user MUST see `#154273`

### Requirement: Derived dark values keep the light value's alpha

When a light colour has an alpha below 1, its derived dark value MUST keep that alpha. The dark
channels MUST be derived from the opaque colour as today, and written as `#rrggbbaa`.

#### Scenario: A translucent surface stays translucent in dark mode
@e2e exclude Generated file content, covered by PHPUnit on DarkPaletteService
- GIVEN `css/tokens/conduction-new.css` declares `--nldesign-hero-cell-background: rgba(255, 255, 255, 0.08)`
- WHEN its dark variant is generated
- THEN the dark value MUST be an 8-digit hex whose alpha is `14`
- AND it MUST NOT be the opaque `#141414` the generator writes today

### Requirement: A design system whose overrides consume its own token ramp SHALL ship a dark counterpart for that ramp

When a design system's `element-overrides.css` paints the shell from its own `--{system}-*`
tokens, every ground-dependent value it reads MUST resolve to a dark value in dark mode. A rule
SHALL read such a value through a token that the system's dark scope remaps (for La Suite: the
Cunningham contextual tokens and the `--lasuite-content-*` aliases), never through a raw light
ramp step, and both dark scopes (the `prefers-color-scheme: dark` media block and the explicit
`data-theme` block) SHALL remap every such token.
Redefining only the shared `--nldesign-*` layer is NOT sufficient: an override that reads the
system ramp with `!important` discards the `--nldesign-*` value entirely, so the dark variant
computes and is then thrown away.

Dark values SHALL be sourced from the upstream design system's own dark palette where one
exists, rather than derived by inverting the light ramp. Cunningham's dark theme keeps the ramp
and remaps its contextual tokens, so the La Suite dark block remaps the same contextuals to the
same ramp steps.

#### Scenario: A ground-dependent token consumed by an override has a dark value
@e2e exclude covered by tests/vitest/lasuiteDarkRamp.spec.js::read no raw gray step and no token the dark blocks leave unmapped (vitest)


- **GIVEN** `element-overrides.css` paints the header from `--lasuite--contextuals--background--surface--primary`
- **WHEN** the dark scope is active
- **THEN** that token resolves to upstream's dark value (`gray-800`)
- **AND** no override rule reads a raw `--lasuite-color-gray-*` step directly

#### Scenario: Redefining only the shared layer fails the check

@e2e exclude a build-time check with no page; proven by tests/vitest/lasuiteDarkRamp.spec.js 'fails when a dark variant redefines only the shared layer' and 'fails when only one of the two dark scopes remaps a token a rule reads'

- **GIVEN** a dark variant that redefines `--nldesign-color-header-background`
- **AND** an override that sets the header from `--lasuite-color-gray-000` with `!important`
- **WHEN** the dark-ramp check (`tests/css/check-lasuite-dark-ramp.js`) runs
- **THEN** it fails, because the token the override actually consumes has no dark value

### Requirement: Translucent override values SHALL be legible on both grounds

A value expressed as a translucent overlay SHALL be defined per ground, or expressed so it
resolves correctly on both. A dark wash intended for a light surface SHALL NOT be reused
unchanged on a dark surface.

#### Scenario: The active-row wash remains visible in dark mode

@e2e tests/e2e/spec-coverage/dark-mode-shell.spec.ts

- **GIVEN** the active navigation row is marked by a translucent wash
- **WHEN** the interface renders in dark mode
- **THEN** the wash is a light wash over the dark navigation surface
- **AND** the row it paints differs from that surface

### Requirement: Dark-mode verification SHALL assert resolved shell values, not only stylesheet injection

Dark-mode coverage for a design system SHALL assert the values the shell resolves to in dark
mode (header, content canvas, content card, navigation and search field), resolved from the
shipped stylesheets in that system's load order, and the contrast of the text on them.
Asserting stylesheet order, scoping and toggle state alone is insufficient: a stylesheet can be
correctly ordered, correctly scoped, and have no effect on the system under test.

#### Scenario: The shell is dark in dark mode
@e2e exclude covered by tests/vitest/lasuiteDarkRamp.spec.js (vitest: the La Suite shell resolved from its shipped stylesheets in load order. Header, content canvas, card, navigation and search field are dark ("resolve %s to a dark surface in dark mode"), the card is lighter than the canvas, and heading, brand header text and the muted search label reach 4.5:1) and tests/e2e/spec-coverage/dark-mode-shell.spec.ts (Playwright: the header and navigation of the probe set render dark with readable text)


- **WHEN** the dark scope is active
- **THEN** the header, navigation, content canvas and card resolve to dark values
- **AND** the card stays lighter than the canvas it sits on
- **AND** text, muted text and brand text on them reach 4.5:1

#### Scenario: Injection-order coverage alone does not satisfy this requirement

@e2e exclude a statement about what counts as coverage, not a behaviour; the resolved-value tests above are what satisfies it

- **GIVEN** a suite that asserts only injection order, scoping and toggle state
- **WHEN** a design system ships no dark ramp for its own tokens
- **THEN** that suite passes while the interface renders light
- **AND** this requirement is therefore NOT met by such a suite

### Requirement: Summer Breeze is legible in light and in both dark scopes

Summer Breeze paints from its own `--summer-*` tokens, so the `--nldesign-*` pairs the dark
generator and `ShippedDarkContrastTest` measure never reach it. The pairs its stylesheets paint
SHALL reach WCAG AA in light mode and in EACH of the two dark scopes of
`css/tokens/dark/summer-breeze.css` on its own: the `prefers-color-scheme` block for users on the
auto theme and the explicit `data-theme-dark` block. The dark file SHALL be generated from the
committed light file, and the dark generator SHALL repair the same pairs (thematiq#1022).

The pairs: body and muted text on a panel, on the page, on a hovered row and on the view-toggle
track; the primary button label on its fill at rest and on hover; the secondary button label on the
primary-light wash at rest and on hover; links on a panel and on the page; each status colour on its
badge fill and on a panel; all at 4.5:1. The input border on the input at 3:1 (WCAG SC 1.4.11).

#### Scenario: Text, buttons, links and status colours reach AA in light mode
@e2e exclude covered by tests/Unit/Service/SummerBreezeContrastTest.php::testEveryPaintedPairReachesAa with its light case (phpunit: body text on the page and a panel, the primary button label on its fill, links, the status colours and the input border at 3:1, all measured on the shipped file)

- **GIVEN** the `summer-breeze` token set is active and the user is on the light theme
- **WHEN** a page renders
- **THEN** body text on the main background, the primary button label on its fill and links on
  the main background reach 4.5:1
- **AND** a text input's border reaches 3:1 against the input

#### Scenario: Both dark scopes remap every colour token and stay legible
@e2e exclude covered by tests/Unit/Service/SummerBreezeContrastTest.php::testBothDarkScopesRemapEveryColourToken (phpunit: every colour literal has a value in both dark scopes and the scopes agree), ::testEveryPaintedPairReachesAa with its two dark cases (the contrast pairs and the input border) and ::testSurfacesFollowTheMode (the page and panels resolve dark)

- **GIVEN** the `summer-breeze` token set is active
- **WHEN** the page renders on the auto theme with a dark OS, or on the explicit dark theme
- **THEN** the main background resolves to a dark colour
- **AND** body text, the primary button label and links reach 4.5:1 on it
- **AND** a text input's border reaches 3:1 against the input
- **AND** every `--summer-color-*` literal of the light file has a value in both dark scopes, and
  the two scopes declare the same values

#### Scenario: The Summer Breeze focus ring reaches 3:1

- **GIVEN** the `summer-breeze` token set is active
- **WHEN** an element receives keyboard focus, in light or in dark mode
- **THEN** its 2px solid outline is `--summer-color-focus` made opaque and reaches 3:1 against the
  page
- **AND** the translucent `--summer-color-focus` stays as the halo around it

#### Scenario: The shipped contrast audit reports the colours Summer Breeze paints

@e2e exclude a generation-time audit over the shipped files; tests/Unit/Service/SummerBreezeContrastTest.php::testTheShippedAuditMeasuresSummerBreezeOnItsOwnColours.

- **GIVEN** `css/tokens/summer-breeze.css` declares no `--nldesign-*` name
- **WHEN** `ShippedTokenSetAuditService` audits it
- **THEN** primary text on primary is measured on `--summer-color-primary-text` and
  `--summer-color-primary`, and primary on background on `--summer-color-primary` and
  `--summer-color-background-plain`, not on the Rijkshuisstijl defaults

#### Scenario: A stale Summer Breeze dark file fails the gate

@e2e exclude a build-time comparison of two shipped files; tests/Unit/Service/SummerBreezeContrastTest.php::testTheDarkFileWasGeneratedFromTheCurrentLightFile.

- **GIVEN** `css/tokens/summer-breeze.css` changed
- **WHEN** the token-set gate runs without regenerating the dark file
- **THEN** it fails, naming `php scripts/generate-dark-variants.php`

### Requirement: The action colour is treated as the primary in a dark variant

When a set declares `--nldesign-color-action`, its generated dark variant MUST hold a dark value
for it and for `--nldesign-color-action-text`. When the light action text reaches 4.5:1 on the
light action colour, the action colour, its hover and its text MUST keep their light values, as the
primary does on its own pair. Otherwise the action colour MUST be derived like any other colour,
and its text MUST be repaired until it reaches 4.5:1 on it. A set that declares the action colour
and no text MUST get the text of its primary as the starting value. A set that declares no action
colour MUST get the dark variant it had.

#### Scenario: A green main button with white text
@e2e exclude Generator rule for a token no shipped set declares, covered by PHPUnit (DarkPaletteActionColourTest)
- GIVEN a set with `--nldesign-color-action: #1a7f37` and white action text
- WHEN its dark variant is generated
- THEN `--nldesign-color-action` MUST stay `#1a7f37`

#### Scenario: An action colour without a text of its own
@e2e exclude Generator rule for a token no shipped set declares, covered by PHPUnit (DarkPaletteActionColourTest)
- GIVEN a set that declares `--nldesign-color-action` and no `--nldesign-color-action-text`
- WHEN its dark variant is generated
- THEN generation MUST succeed
- AND the dark variant MUST hold an action text that reaches 4.5:1 on the dark action colour

#### Scenario: A set without an action colour
@e2e exclude Regression over every shipped set, covered by a forced regeneration and PHPUnit (ActionColourTokenTest)
- GIVEN any shipped token set
- WHEN its dark variant is regenerated
- THEN the file MUST be identical to the committed one

### Requirement: The Bands a Portal Paints Pass in the Dark Variant

The repair loop MUST also check, at AA 4.5:1: the hero title and body colours against
`--nldesign-hero-background-color` when the set names it, else against `--nldesign-color-primary`;
`--nldesign-color-footer-text` against the footer's bottom band (`--nldesign-color-footer-background`
mixed 80% with black, as `public-bridge.css` paints it); and `--nldesign-color-primary-hover`
under `--nldesign-color-primary-text`, repairing the hover fill.

#### Scenario: Zuiddrecht's hero, legal band and hover read
@e2e exclude Pure generator logic: tests/Unit/Service/DarkPaletteServiceTest.php (testTheRepairLoopFixesTheHeroGroundTheLegalBandAndThePrimaryHover, testEveryShippedDarkVariantPassesThePortalPairs)
- GIVEN the dark palette v9 wrote for zuiddrecht: hero type #111111 on #13202e, primary text #111111 on hover #234a78, footer text #2e2e2e on a #7fa6d4 footer
- WHEN the repair loop runs
- THEN each of those pairs MUST reach 4.5:1
