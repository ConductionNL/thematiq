# commonground-token-set Specification

## Purpose
Common Ground is the programme of the Vereniging van Nederlandse Gemeenten (VNG). Conduction offers
self-hosted Nextcloud workplaces (DAWO) on commonground.nu, "powered by Conduction", and those
tenants wear the Common Ground look: two overlapping circles, yellow and cyan, sharing a navy
diamond. The set themes Nextcloud with a navy bar, navy actions, yellow and cyan as fills only,
6px corners and Nunito Sans. Its values come from ConductionNL/design-system
`screens-src/commonground/` (12 December 2026). This capability holds what the set declares and the
contrast every text pair in it reaches.

## Requirements

### Requirement: The Set Declares The Common Ground Palette
`css/tokens/commonground.css` MUST be one flat `:root` block on the `--nldesign-*` vocabulary. The
interactive colour MUST be navy #143462 with hover #1B4D97, for the primary, buttons, the header
background and the selected navigation entry. Links MUST be #006B99, the cyan as text, with navy
as their hover. Yellow #F6AD00 MUST be the accent, MUST carry navy text and MUST NOT paint any
primary, link, button or focus token. Cyan #00A1E5 MUST NOT be a text, link, button or focus
colour. The radius scale MUST be 6px for controls and 12px for containers, the portal's the same.
`token-sets.json` MUST name the set `Common Ground` on the `nldesign` design system with primary
colour #143462, background colour #F5F7FA (the workspace), a logo, a dark logo and a favicon.

#### Scenario: The manifest matches the file
@e2e exclude Read from token-sets.json and the token file: tests/vitest/commongroundTokenSet.spec.js ("the manifest entry") checks the primary against `--nldesign-color-primary` and the background against the content surface, and tests/vitest/restrictedTokenSetManifestLogos.spec.js checks each logo the entry names is a self-contained SVG
- GIVEN the shipped `commonground` entry and `css/tokens/commonground.css`
- WHEN the primary and the background colour are compared
- THEN the manifest's primary MUST equal `--nldesign-color-primary`
- AND its background MUST equal the content surface token
- AND each logo it names MUST exist as a self-contained SVG

#### Scenario: Yellow and cyan paint nothing interactive
@e2e exclude Read from the token file: tests/vitest/commongroundTokenSet.spec.js checks every button, link, primary and focus token
- GIVEN the light token file
- WHEN every token whose name says button, link, primary or focus is read
- THEN none MUST carry #F6AD00, #FFC200 or #00A1E5

### Requirement: The Seam Runs Along The Top Of The Navy Bar
The set MUST declare the brand stripe as the Common Ground seam: yellow #F6AD00 and cyan #00A1E5,
half and half, 4px high. Its layout defaults MUST turn on the stripe on the top edge of the bar, a
264px navigation and the rail selected entry (board commonground/Sidebar: a 4px navy rail on the
light blue #EBF8FD, corners 6px, the label in 700). The layout block MUST NOT name the light
workplace layout or a workplace header style, so Nextcloud's own bar is drawn in navy. An
administrator's stored choice MUST win.

#### Scenario: The layout block
@e2e exclude Read from token-sets.json: tests/vitest/commongroundTokenSet.spec.js and LayoutOptionsServiceTest resolve the block
- GIVEN the shipped `commonground` entry
- WHEN its `layout` block is read
- THEN it MUST be stripe on, edge `top`, 264px, `rail`, and nothing else

#### Scenario: The seam on the page
- GIVEN an instance with the `commonground` set active
- WHEN a signed-in page is drawn
- THEN the bar MUST be navy #143462 with white text on it
- AND the stripe image MUST be yellow #F6AD00 for the first half and cyan #00A1E5 for the second

### Requirement: Every Text Pair Reaches AA
Every text and background pair the set names MUST reach 4.5:1 in light and in both dark scopes:
text, muted text, links, the status colours and the accent text on a card and on the workspace;
the primary button label; the primary on its light tint; the header text on the bar; the selected
navigation label on Nextcloud 34's wash and on the solid fill of 32 and 33; the badge number on its
ground; each status pill label and each of the seven hue texts on its tint; the accent text on the
accent tint; the attention text on the attention ground; the footer, hero and hero button labels.
In the light the accent text MUST also reach 4.5:1 on the yellow itself. A control border MUST
reach 3:1 against a card. The figures the token file header states MUST be the measured ones.

#### Scenario: Light and dark pairs
@e2e exclude Computed from the token files: tests/vitest/commongroundTokenSet.spec.js resolves the cascade and computes each ratio
- GIVEN the light file, and the generated dark file with `css/token-overrides/commonground.css` on top, per dark scope
- WHEN each named pair is measured
- THEN no pair MUST fall below its minimum

#### Scenario: The header's figures are measured
@e2e exclude Computed from the token files: tests/vitest/commongroundTokenSet.spec.js
- GIVEN the ratios the header of `css/tokens/commonground.css` names
- WHEN each is computed from the colours
- THEN it MUST equal the stated figure, rounded to two places

#### Scenario: The selected entry on the page
- GIVEN an instance with the `commonground` set active
- WHEN the Files navigation is drawn
- THEN the entry you are on MUST carry the navy label on the light blue, at least 4.5:1

#### Scenario: The bar stays navy in the dark
@e2e exclude Read from the files: tests/vitest/commongroundTokenSet.spec.js reads both dark scopes of the overrides
- GIVEN `css/token-overrides/commonground.css`
- WHEN its two dark scopes are read
- THEN each MUST set the header background #143462 and the header text #ffffff, and the file MUST declare nothing outside a dark scope

#### Scenario: The dark variant is fresh
@e2e exclude Read from the files: tests/vitest/commongroundTokenSet.spec.js compares the hash
- GIVEN `css/tokens/dark/commonground.css`
- WHEN its header's sha256 is compared with the light file
- THEN they MUST match

### Requirement: The Logos Are The Common Ground Mark
The set MUST ship `img/logos/commonground.svg` and `img/logos/commonground-dark.svg` (the two circles
and the navy diamond with a white wordmark, for the navy bar), `commonground-on-light.svg` (the same
mark with the navy wordmark, for the white login card), `commonground-emblem.svg` (the mark alone,
the favicon) and `commonground-emblem-grey.svg` (the grey mark, the login watermark), each a
self-contained SVG with inline fills, drawn from the design-system set. The login card MUST draw
the navy wordmark in the light and the white one in the system dark preference, 140 by 56 pixels
22px from the top, with the same selectors and importance as the NL Design rule it overrides.

#### Scenario: The login card logo
@e2e exclude Read from the stylesheets: tests/vitest/commongroundTokenSet.spec.js compares the rule selector for selector with the NL Design rule
- GIVEN the override rule for `#body-login .guest-box.login-box::after`
- WHEN its selectors and declarations are read, light and dark
- THEN the selectors MUST equal the base rule's, the light rule MUST draw `commonground-on-light.svg` at 140 by 56 and 22px, and the dark one `commonground-dark.svg`

#### Scenario: The logo files
@e2e exclude Read from the files: tests/vitest/commongroundTokenSet.spec.js
- GIVEN the five files
- WHEN each is read
- THEN it MUST start with `<svg`, hold no `<style>` and no `href`, and draw the cyan #00A1E5 and the logo yellow #FFC200 (the grey emblem excepted), with the diamond navy #143462 except on the dark logo, where it is white

### Requirement: The Set Is Restricted To Permitted Use
The entry MUST declare a restricted licence held by the Vereniging van Nederlandse Gemeenten, and
`css/tokens/commonground.LICENSE.md` MUST state that the name, logo and house style are VNG's, that
use for commonground.nu was confirmed by Ruben van der Linde on 12 December 2026, and whom to ask
otherwise. The licence table in the docs MUST list the set.

#### Scenario: The licence gate lists Common Ground
- GIVEN the admin theming page
- WHEN the licence gate is drawn
- THEN it MUST list `Common Ground` as a restricted set

### Requirement: Nunito Sans Is Served
The set MUST name Nunito Sans first, and `css/fonts.css` and `css/systems/nldesign/fonts.css` MUST
serve it in 400, 600, 700 and 800 from the app's own files under the SIL Open Font License.

#### Scenario: The weights are served
- GIVEN `css/fonts.css`
- WHEN its Nunito Sans faces are read
- THEN the weights MUST be 400, 600, 700 and 800 and each file MUST exist

### Requirement: The Login Copy Is Dutch First, Plain
Every login string of the entry MUST carry `nl` then `en`, both non-empty, in the "je" register,
with no em-dash, and MUST name no single organisation, because many tenants share the set.

#### Scenario: A string of the entry
@e2e exclude Read from token-sets.json: tests/vitest/commongroundTokenSet.spec.js
- GIVEN every string of the `login` block
- WHEN each is read
- THEN its keys MUST be `nl`, `en` in that order and neither MUST contain an em-dash or address the reader as "u"
