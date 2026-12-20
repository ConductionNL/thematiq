# simple-brand-form Specification

## Purpose
An administrator creates a complete house style from a name, a primary colour, a background colour and an optional logo. Created by archiving change authoring-simple-brand-form.

## Requirements

### Requirement: An administrator creates a house style from a short form

The Custom token sets block on Settings > Administration > Theming MUST offer a form with a name, a primary colour, a background colour and an optional logo. Saving it MUST store a custom token set through the same store path as an upload, so it appears in the Design token set dropdown and can be edited, exported, previewed and mapped to groups like any other custom set.

#### Scenario: An administrator creates a house style from a red and a white
@e2e exclude covered by tests/Unit/Controller/BrandFormControllerTest.php::testCreatesACompleteSetWithThemingAndLogo (phpunit) and tests/Unit/Service/BrandFormServiceTest.php::testRedAndWhiteGiveACompleteSetWithReadableText (phpunit)

- GIVEN an administrator on Settings > Administration > Theming
- WHEN they enter the name "Gemeente Voorbeeld", primary `#c8102e`, background `#ffffff`, a logo, and save
- THEN the Design token set dropdown MUST offer "Gemeente Voorbeeld"
- AND selecting it MUST render primary buttons in `#c8102e` with readable text
- AND the theming-sync dialog MUST offer the logo and `#c8102e` for Nextcloud core theming

#### Scenario: The name is already taken
@e2e exclude covered by tests/Unit/Controller/BrandFormControllerTest.php::testTakenNameStoresNothing (phpunit) and tests/vitest/admin-brand-form.spec.js::posts the name and both colours, and reports a taken name (vitest)

- GIVEN a custom token set named "Gemeente Voorbeeld" exists
- WHEN an administrator saves the form with the same name
- THEN nothing MUST be stored
- AND the form MUST say the name is taken

### Requirement: The derived set is complete

The generated set MUST declare every token the vocabulary audit requires (`TokenSetVocabularyAuditService::REQUIRED_TOKENS`). Tokens the form does not ask for MUST take the defaults layer values. The derivation MUST be the same in the browser preview and on the server.

#### Scenario: The audit finds nothing missing

@e2e exclude a unit-suite property; proven by tests/Unit/Service/BrandFormServiceTest.php::testAuditFindsNothingMissing

- GIVEN a set created from the form
- WHEN `npm run audit:token-sets` runs over it
- THEN it MUST report no missing required token

#### Scenario: The preview shows what will be stored

@e2e exclude the preview is painted by js/admin.js from js/lib/brandForm.js; tests/vitest/admin-brand-form.spec.js (vitest, 'repaints the preview with the hover shade the server stores') drives the form and compares against the derivation tests/vitest/brandForm.spec.js proves equal to the PHP one (tests/Unit/fixtures/brand-form-parity.json).

- GIVEN an administrator filling in the form
- WHEN they change the primary colour
- THEN the preview MUST repaint the primary button and its hover shade with the values the server
  will store (the form shows no pressed sample; the pressed shade is stored with the set and
  proven by the derivation parity)

### Requirement: Text on primary is chosen for contrast

The form MUST choose black or white text on the primary colour, whichever reaches the higher contrast, and MUST show the contrast of text on primary against 4.5:1 and of primary on background against 3:1 before saving. A result below either threshold MUST be shown as a warning and MUST NOT block saving.

#### Scenario: A light brand colour gets dark text
@e2e exclude covered by tests/Unit/Service/BrandFormServiceTest.php::testLightPrimaryGetsBlackText (phpunit) and tests/vitest/admin-brand-form.spec.js::shows both ratios with their thresholds and warns without blocking (vitest)

- GIVEN an administrator enters primary `#ffd200`
- WHEN the form computes the text colour
- THEN it MUST choose black text
- AND it MUST show a contrast of at least 4.5:1

#### Scenario: A mid-tone colour is warned about, not refused
@e2e exclude covered by tests/Unit/Controller/BrandFormControllerTest.php::testLowContrastIsStoredWithTheRatios (phpunit) and tests/vitest/admin-brand-form.spec.js::shows both ratios with their thresholds and warns without blocking (vitest)

- GIVEN an administrator enters a primary that reaches less than 3:1 on the background, for example `#ffd200` on white
- WHEN they save
- THEN the set MUST be stored
- AND the form MUST show the contrast warning with the ratio and the 3:1 threshold

### Requirement: The form endpoint is admin-only

`POST /settings/tokensets/from-colours` MUST carry `#[AuthorizedAdminSetting(OCA\Thematiq\Settings\Admin::class)]` and MUST refuse a colour that is not a hex colour with 400.

#### Scenario: A non-admin cannot create a set
@e2e exclude covered by tests/Unit/Controller/BrandFormControllerTest.php::testEndpointsAreAdminOnly (phpunit; AuthorizedAdminSetting answers 403 before the method runs)

- GIVEN a signed-in user who is not an administrator
- WHEN they call `POST /apps/thematiq/settings/tokensets/from-colours`
- THEN the response MUST be 403 and nothing MUST be stored

### Requirement: The form may give the main button its own colour

The form MUST offer one box, not ticked by default, labelled "Give the main button its own color",
with a colour field that is disabled until the box is ticked. With the box ticked the derived set
MUST hold `--nldesign-color-action` (the chosen colour), `--nldesign-color-action-hover` (that
colour 15% darker) and `--nldesign-color-action-text` (black or white, whichever contrasts better).
The preview MUST show the main button in the action colour and the readout MUST add the contrast of
the text on it. With the box not ticked the derived set MUST hold no action token and MUST be the
set the form made before. The browser and the server MUST derive the same values. A value that is
not a hex colour MUST be refused with 400.

#### Scenario: A green main button on a blue house style
@e2e exclude covered by tests/vitest/admin-brand-form.spec.js::gives the main button its own colour only when the box is ticked (vitest) and tests/Unit/Service/BrandFormServiceTest.php::testAnActionColourBringsItsHoverAndText (phpunit)
- GIVEN an administrator on "Start from your colors" with primary `#1a67a3`
- WHEN they tick "Give the main button its own color" and choose `#1f883d`
- THEN the sample button MUST be `#1f883d`
- AND the created set MUST declare `--nldesign-color-action: #1f883d`
- AND its header MUST stay `#1a67a3`

#### Scenario: The box is not ticked
@e2e exclude Derivation, covered by PHPUnit (BrandFormServiceTest) and the parity fixture
- GIVEN an administrator who leaves the box alone
- WHEN the house style is created
- THEN the set MUST declare no action token
