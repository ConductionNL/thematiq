# proxyservices-token-set Specification

## Purpose
Proxy Services B.V. (proxy.nl, Rotterdam) runs Managed Nextcloud on the Proxy Platform and is a
Nextcloud partner. The Conduction and Proxy environments and the client portal Mijn Proxy wear the
Proxy look: white with black type, one orange, square buttons and Poppins. Its values come from
ConductionNL/design-system `screens-src/proxyservices/` (12 December 2026). This capability holds
what the set declares and the contrast every text pair in it reaches.

## Requirements

### Requirement: The Set Declares The Proxy Palette
`css/tokens/proxyservices.css` MUST be one flat `:root` block on the `--nldesign-*` vocabulary. The
interactive colour MUST be Proxy black #1e1e1e with hover #0e2431, for the primary, links, the
focus ring and the selected navigation entry. Proxy orange #fa3200 MUST be the accent, the count
badge and the primary button of the component library, and every label on it MUST be black
#000000. The orange MUST NOT be a text, link, primary or focus colour; as text it MUST be #b82500.
Every radius MUST be 0 except the pill. `token-sets.json` MUST name the set `Proxy Services` on the
`nldesign` design system with primary colour #1e1e1e, background colour #f5f5f5 (the ground), a
logo, a dark logo and a favicon.

#### Scenario: The manifest matches the file
@e2e exclude Read from token-sets.json and the token file: tests/vitest/proxyservicesTokenSet.spec.js ("the manifest entry") checks the primary against `--nldesign-color-primary` and the background against the content surface, and tests/vitest/restrictedTokenSetManifestLogos.spec.js checks each logo the entry names is a self-contained SVG
- GIVEN the shipped `proxyservices` entry and `css/tokens/proxyservices.css`
- WHEN the primary and the background colour are compared
- THEN the manifest's primary MUST equal `--nldesign-color-primary`
- AND its background MUST equal the content surface token
- AND each logo it names MUST exist as a self-contained SVG

#### Scenario: The orange carries black and is never text
@e2e exclude a pure data rule on css/tokens/proxyservices.css, not a page property; 
- GIVEN the light token file
- WHEN every token whose name says link, primary or focus, and every text colour, is read
- THEN none MUST carry #fa3200
- AND every label on the orange MUST be #000000

### Requirement: The Flame Line Runs Under The White Bar
The set MUST declare the brand stripe as the flame line: 3px, 72px orange #fa3200 and then black
#1e1e1e to the edge, two solid blocks. Its layout defaults MUST turn on the light workplace, the
workplace header style, the stripe on the bottom edge of the bar (the default edge), a 264px
navigation and the rail selected entry (board proxyservices/Sidebar: a straight 3px black rail on
proxy.nl's grey #efefef, the label in 600). An administrator's stored choice MUST win.

#### Scenario: The layout block
@e2e exclude a pure data rule on the shipped token-sets.json entry, not a page property; tests/vitest/proxyservicesTokenSet.spec.js and
- GIVEN the shipped `proxyservices` entry
- WHEN its `layout` block is read
- THEN it MUST be the light workplace, the workplace header, stripe on, 264px, `rail`, and nothing else

#### Scenario: The flame line on the page
- GIVEN an instance with the `proxyservices` set active
- WHEN a signed-in page is drawn
- THEN the bar MUST be white with the ink on it
- AND the stripe image MUST be orange #fa3200 first and black #1e1e1e after it

### Requirement: Every Text Pair Reaches AA
Every text and background pair the set names MUST reach 4.5:1 in light and in both dark scopes:
text, muted text, links, the status colours and the accent text on a card and on the workspace;
the primary button label; the primary on its light tint; the header text on the bar; the selected
navigation label on Nextcloud 34's wash and on the solid fill of 32 and 33; the badge number on its
ground; each status pill label and each of the seven hue texts on its tint; the accent text on the
accent tint; the attention text on the attention ground; the footer, hero and hero button labels.
In the light the accent text MUST also reach 4.5:1 on the orange itself. A control border MUST
reach 3:1 against a card. The figures the token file header states MUST be the measured ones.

#### Scenario: Light and dark pairs
@e2e exclude a pure data rule over the light and generated dark token files, every pair in every dark scope, which no single page draws; tests/vitest/proxyservicesTokenSet.spec.js resolves
- GIVEN the light file, and the generated dark file with `css/token-overrides/proxyservices.css` on top, per dark scope
- WHEN each named pair is measured
- THEN no pair MUST fall below its minimum

#### Scenario: The header's figures are measured
@e2e exclude a pure data rule: the figures in the token file header against its own colours, not a page property; tests/vitest/proxyservicesTokenSet.spec.js
- GIVEN the ratios the header of `css/tokens/proxyservices.css` names
- WHEN each is computed from the colours
- THEN it MUST equal the stated figure, rounded to two places

#### Scenario: The selected entry on the page
- GIVEN an instance with the `proxyservices` set active
- WHEN the Files navigation is drawn
- THEN the entry you are on MUST carry the ink label on the grey with the black rail, at least 4.5:1

#### Scenario: The dark variant is fresh
@e2e exclude a pure data rule: the generated dark file header hash against the light file, not a page property; tests/vitest/proxyservicesTokenSet.spec.js compares the hash
- GIVEN `css/tokens/dark/proxyservices.css`
- WHEN its header's sha256 is compared with the light file
- THEN they MUST match

### Requirement: The Logos Are The Proxy Wordmark And Flame
The set MUST ship `img/logos/proxyservices.svg` (the wordmark in Proxy black with the orange flame,
for the white bar and the white login card), `proxyservices-dark.svg` (the same wordmark in white),
`proxyservices-emblem.svg` (the orange flame, the favicon and the bar mark) and
`proxyservices-emblem-grey.svg` (the grey flame, the login watermark), each a self-contained SVG
with inline fills, traced in the design-system set from proxy.nl's PNG logo. The login card MUST
draw the black wordmark in the light and the white one in the system dark preference, 200 by 56
pixels 22px from the top, with the same selectors and importance as the NL Design rule it
overrides.

#### Scenario: The login card logo
@e2e exclude a pure data rule on the override stylesheet (selector-for-selector equality with the NL Design rule), not a page property; 
- GIVEN the override rule for `#body-login .guest-box.login-box::after`
- WHEN its selectors and declarations are read, light and dark
- THEN the selectors MUST equal the base rule's, the light rule MUST size the logo 200 by 56 at 22px, and the dark one MUST draw `proxyservices-dark.svg`

#### Scenario: The logo files
@e2e exclude a pure data rule on the four shipped SVG files (no style element, no href, fills), not a page property; tests/vitest/proxyservicesTokenSet.spec.js
- GIVEN the four files
- WHEN each is read
- THEN it MUST start with `<svg`, hold no `<style>` and no `href`, the wordmarks and the emblem MUST draw the orange #FA3200, and the light wordmark MUST be Proxy black #1E1E1E

### Requirement: The Set Is Restricted To Permitted Use
The entry MUST declare a restricted licence held by Proxy Services B.V., and
`css/tokens/proxyservices.LICENSE.md` MUST state that the name, wordmark, flame and house style are
Proxy Services', that use for the Conduction and Proxy environments and the client portal was
confirmed by Ruben van der Linde on 12 December 2026, and whom to ask otherwise. The licence table
in the docs MUST list the set.

#### Scenario: The licence gate lists Proxy Services
- GIVEN the admin theming page
- WHEN the licence gate is drawn
- THEN it MUST list `Proxy Services` as a restricted set

### Requirement: Poppins Is Served
The set MUST name Poppins first, and `css/fonts.css` and `css/systems/nldesign/fonts.css` MUST serve
it in 400, 500 and 600 from the app's own files under the SIL Open Font License.

#### Scenario: The weights are served
- GIVEN `css/fonts.css`
- WHEN its Poppins faces are read
- THEN the weights MUST be 400, 500 and 600 and each file MUST exist

### Requirement: The Login Copy Is Dutch First, Plain
Every login string of the entry MUST carry `nl` then `en`, both non-empty, in the "je" register,
with no em-dash.

#### Scenario: A string of the entry
@e2e exclude Read from token-sets.json: tests/vitest/proxyservicesTokenSet.spec.js
- GIVEN every string of the `login` block
- WHEN each is read
- THEN its keys MUST be `nl`, `en` in that order and neither MUST contain an em-dash or address the reader as "u"

### Requirement: The Sign-In Button Is The Orange With Black On It
With the proxyservices set active, the login page's sign-in button MUST be #fa3200 with #000000 text (5.52:1) in the
light and both dark scopes, and MUST turn #ffffff with #000000 text under the pointer. Nextcloud's primary buttons
outside the login page MUST keep the set's primary colour, Proxy black #1e1e1e.

#### Scenario: The login page
@e2e exclude covered by tests/vitest/proxyservicesTokenSet.spec.js::is the orange with black on it in the light scheme and tests/vitest/proxyservicesTokenSet.spec.js::is the orange with black on it in the dark (system preference) scheme and tests/vitest/proxyservicesTokenSet.spec.js::is the orange with black on it in the dark (explicit theme) scheme (vitest)
- GIVEN the proxyservices set
- WHEN the Nextcloud login page is open
- THEN the sign-in button MUST be #fa3200 with black text
- AND under the pointer it MUST be white with black text

#### Scenario: A primary button in an app
@e2e exclude covered by tests/vitest/proxyservicesTokenSet.spec.js::leaves Nextcloud primary elsewhere Proxy black (vitest)
- GIVEN the proxyservices set
- WHEN an app page with a primary button is open
- THEN that button MUST keep the set's primary colour #1e1e1e
