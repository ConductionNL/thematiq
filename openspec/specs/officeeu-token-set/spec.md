# officeeu-token-set Specification

## Purpose
Office EU is the European office suite of EUfforic Europe B.V. (The Hague), built on Nextcloud Hub,
and a partner of Conduction. Its own environment, its customer environments and its client portal
wear the Office EU look: a navy bar, one bright blue for every action, the yellow EU tag,
Montserrat and rounded corners. Its values come from ConductionNL/design-system
`screens-src/officeeu/` (12 December 2026). This capability holds what the set declares and the
contrast every text pair in it reaches.

## Requirements

### Requirement: The Set Declares The Office EU Palette
`css/tokens/officeeu.css` MUST be one flat `:root` block on the `--nldesign-*` vocabulary. The
interactive colour MUST be blue #1570EF with hover #175CD3, for the primary, buttons and the focus
ring. The header background MUST be navy #020434 with white text, and headings MUST be navy.
Links MUST be #175CD3 with navy as their hover. Yellow #FFE600 MUST be the accent and the count
badge, MUST carry navy text and MUST NOT paint any primary, link, button or focus token. Teal
#00979E MUST NOT be a text, link, button or focus colour. The radius scale MUST be 8px for controls
and 16px for containers, the portal's the same. `token-sets.json` MUST name the set `Office EU` on
the `nldesign` design system with primary colour #1570EF, background colour #F9F9F9 (the ground), a
logo, a dark logo and a favicon.

#### Scenario: The manifest matches the file
@e2e exclude Read from token-sets.json and the token file: tests/vitest/officeeuTokenSet.spec.js ("the manifest entry") checks the primary against `--nldesign-color-primary` and the background against the content surface, and tests/vitest/restrictedTokenSetManifestLogos.spec.js checks each logo the entry names is a self-contained SVG
- GIVEN the shipped `officeeu` entry and `css/tokens/officeeu.css`
- WHEN the primary and the background colour are compared
- THEN the manifest's primary MUST equal `--nldesign-color-primary`
- AND its background MUST equal the content surface token
- AND each logo it names MUST exist as a self-contained SVG

#### Scenario: Yellow and teal paint nothing interactive
@e2e exclude Read from the token file: tests/vitest/officeeuTokenSet.spec.js checks every button, link, primary and focus token
- GIVEN the light token file
- WHEN every token whose name says button, link, primary or focus is read
- THEN none MUST carry #FFE600 or #00979E
- AND no text or label token MUST be #00979E

### Requirement: The Tag Line Runs Along The Top Of The Navy Bar
The set MUST declare the brand stripe as the tag line: a 4px navy #020434 line that ends in a 96px
yellow #FFE600 block. Its layout block MUST turn on the stripe on the top edge, a 264px navigation,
the rail selected entry, the light workplace layout and the header style `dark`, and nothing else.
An administrator's stored choice MUST win.

#### Scenario: The layout block
@e2e exclude Read from token-sets.json: tests/vitest/officeeuTokenSet.spec.js and LayoutOptionsServiceTest resolve the block
- GIVEN the shipped `officeeu` entry
- WHEN its `layout` block is read
- THEN it MUST be the light workplace layout, stripe on, edge `top`, 264px, `rail`, header style `dark`, and nothing else

#### Scenario: The dark workplace bar loads for the set
@e2e exclude Stylesheet resolution only: tests/Unit/Service/LayoutOptionsServiceTest testOfficeEuWearsTheTagLineTheDarkBarAndTheRail
- GIVEN no stored choice and the active set `officeeu`
- WHEN the stylesheets are resolved
- THEN `header-workplace` MUST be among them with `header-dark` right after it

#### Scenario: The tag line on the page
- GIVEN an instance with the `officeeu` set active
- WHEN a signed-in page is drawn
- THEN the bar MUST be navy #020434 with white text on it
- AND the stripe image MUST be navy, ending in a yellow #FFE600 block

### Requirement: Every Text Pair Reaches AA
Every text and background pair the set names MUST reach 4.5:1 in light and in both dark scopes:
text, muted text, links, the status colours and the accent text on a card and on the workspace;
the primary button label; the light primary text on its tint; the header text on the bar; the selected
navigation label on Nextcloud 34's wash and on the solid fill of 32 and 33; the badge number on its
ground; each status pill label and each of the seven hue texts on its tint; the accent text on the
accent tint; the attention text on the attention ground; the footer, hero and hero button labels.
In the light the accent text MUST also reach 4.5:1 on the yellow itself. A control border and the
blue rail on its tint MUST reach 3:1 against their ground; the bright blue is never text. The figures the token file header states MUST be the measured ones.

#### Scenario: Light and dark pairs
@e2e exclude Computed from the token files: tests/vitest/officeeuTokenSet.spec.js resolves the cascade and computes each ratio
- GIVEN the light file, and the generated dark file with `css/token-overrides/officeeu.css` on top, per dark scope
- WHEN each named pair is measured
- THEN no pair MUST fall below its minimum

#### Scenario: The header's figures are measured
@e2e exclude Computed from the token files: tests/vitest/officeeuTokenSet.spec.js
- GIVEN the ratios the header of `css/tokens/officeeu.css` names
- WHEN each is computed from the colours
- THEN it MUST equal the stated figure, rounded to two places

#### Scenario: The selected entry on the page
- GIVEN an instance with the `officeeu` set active
- WHEN the Files navigation is drawn
- THEN the entry you are on MUST carry its label on the blue tint, at least 4.5:1

#### Scenario: The bar stays navy in the dark
@e2e exclude Read from the files: tests/vitest/officeeuTokenSet.spec.js reads both dark scopes of the overrides
- GIVEN `css/token-overrides/officeeu.css`
- WHEN its two dark scopes are read
- THEN each MUST set the header background #0A0B2E and the header text #ffffff, and the file MUST declare no colour outside a dark scope

#### Scenario: The dark variant is fresh
@e2e exclude Read from the files: tests/vitest/officeeuTokenSet.spec.js compares the hash
- GIVEN `css/tokens/dark/officeeu.css`
- WHEN its header's sha256 is compared with the light file
- THEN they MUST match

### Requirement: The Logos Are Office EU's Own
The set MUST ship `img/logos/officeeu.svg` and `img/logos/officeeu-dark.svg` (the white wordmark
with the yellow tag, office.eu's footer logo, for the navy bar), `officeeu-on-light.svg` (the navy
wordmark, office.eu's header logo, for the white login card), `officeeu-emblem.svg` (the tag mark,
the favicon) and `officeeu-emblem-grey.svg` (the grey mark, the login watermark), each a
self-contained SVG with inline fills. The login card MUST draw the navy wordmark in the light and
the white one in the system dark preference, 187 by 56 pixels 22px from the top, with the same
selectors and importance as the NL Design rule it overrides.

#### Scenario: The login card logo
@e2e exclude Read from the stylesheets: tests/vitest/officeeuTokenSet.spec.js compares the rule selector for selector with the NL Design rule
- GIVEN the override rule for `#body-login .guest-box.login-box::after`
- WHEN its selectors and declarations are read, light and dark
- THEN the selectors MUST equal the base rule's, the light rule MUST draw `officeeu-on-light.svg` at 187 by 56 and 22px, and the dark one `officeeu-dark.svg`

#### Scenario: The logo files
@e2e exclude Read from the files: tests/vitest/officeeuTokenSet.spec.js
- GIVEN the five files
- WHEN each is read
- THEN it MUST start with `<svg`, hold no `<style>` and no `href`, the light and dark wordmarks MUST carry the yellow #FFE600 tag, and the on-light wordmark MUST be navy #020434

### Requirement: Files Wears The Office EU Boards
Nextcloud Files MUST follow the boards `screens-src/officeeu/Files*` (design-system#1499) where a
token or a stylesheet reaches: the ink #181D27 as the main text, #535862 for sizes and dates, the
list header on #FAFAFA with 12px uppercase labels, 54px rows with the name in 600 and the extension
muted, the open and the checked row on the blue tint with a 4px blue rail, the selection bar on the
blue tint, the current crumb in navy 600, the empty folder as a dashed drop zone in the field edge
with 16px corners, and a search hit on the yellow tag with navy text. Every Files rule MUST live in
`css/token-overrides/officeeu.css` and start at `#content.app-files`, so no other app changes.

#### Scenario: The Files rules
@e2e exclude Read from the stylesheet: tests/vitest/officeeuTokenSet.spec.js checks the scope and each declaration
- GIVEN `css/token-overrides/officeeu.css`
- WHEN its Files rules are read
- THEN every selector MUST start at `#content.app-files`
- AND the rows MUST be 54px with the blue rail on the open and the checked row

### Requirement: The Set Is Restricted To Permitted Use
The entry MUST declare a restricted licence held by EUfforic Europe B.V., and
`css/tokens/officeeu.LICENSE.md` MUST state that the name, logo and house style are EUfforic
Europe's, that use for Office EU's environments was confirmed by Ruben van der Linde on 12 December
2026, and whom to ask otherwise. The licence table in the docs MUST list the set.

#### Scenario: The licence gate lists Office EU
- GIVEN the admin theming page
- WHEN the licence gate is drawn
- THEN it MUST list `Office EU` as a restricted set

### Requirement: Montserrat Is Served
The set MUST name Montserrat first, and `css/fonts.css` and `css/systems/nldesign/fonts.css` MUST
serve it in 400, 500, 600 and 700 from the app's own files under the SIL Open Font License.

#### Scenario: The weights are served
- GIVEN `css/fonts.css`
- WHEN its Montserrat faces are read
- THEN the weights MUST be 400, 500, 600 and 700 and each file MUST exist

### Requirement: The Login Copy Is Dutch First, Plain
Every login string of the entry MUST carry `nl` then `en`, both non-empty, in the "je" register,
with no em-dash.

#### Scenario: A string of the entry
@e2e exclude Read from token-sets.json: tests/vitest/officeeuTokenSet.spec.js
- GIVEN every string of the `login` block
- WHEN each is read
- THEN its keys MUST be `nl`, `en` in that order and neither MUST contain an em-dash or address the reader as "u"

### Requirement: The officeeu set draws no recommendations strip in Files

The officeeu set MUST leave the recommendations strip out of the Files list,
and MUST leave every other Files list header in place.

#### Scenario: Files on the officeeu set with the recommendations app enabled
@e2e exclude covered by tests/vitest/officeeuTokenSet.spec.js::leaves out the recommendations strip above the Files list, no other list header (vitest)

- **GIVEN** the officeeu set is active, the recommendations app is enabled and a user opens Files
- **THEN** no strip of recommended files shows above the rows
- **AND** the breadcrumb, the filters and the rows stay

### Requirement: The officeeu set draws the Files navigation of its board

The officeeu set MUST leave the Tags view and the folder tree out of the Files
navigation, and MUST leave every other Files view in place.

#### Scenario: Files on the officeeu set
@e2e exclude covered by tests/vitest/officeeuTokenSet.spec.js::leaves out the Files views the board does not draw: Tags and the folder tree, nothing else (vitest)

- **GIVEN** the officeeu set is active and a user opens Files
- **THEN** the navigation shows no Markering and no Mapboom entry
- **AND** Alle bestanden, Recent, Favorieten and the shared views stay
