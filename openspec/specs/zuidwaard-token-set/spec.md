# zuidwaard-token-set Specification

## Purpose
Zuidwaard Installatietechniek is an installation company that does not exist, in Zuiddrecht, the demo town that does not exist: the business setup of the workspace-demo, so a demonstration never borrows the house style of a real company. Its token set themes Nextcloud as a light workplace: a white top bar and navigation with the sun line along the top, a grey workspace with white cards, navy for actions, the sun as the accent and Source Sans 3. This capability holds what the set declares and the contrast every text pair in it reaches.

## Requirements

### Requirement: The Set Declares The Zuidwaard Palette
`css/tokens/zuidwaard.css` MUST be one flat `:root` block on the `--nldesign-*` vocabulary. The
interactive colour MUST be navy #243B6B with hover #182A4F, for the primary, links and buttons.
Sun orange #F28C28 MUST be the accent and MUST NOT paint any primary, link, button or focus token.
The count badge MUST be the sun with ink #1B1C1D on it. The selected navigation entry MUST be the
navy wash with the deep navy #182A4F label. The radius scale MUST be Nextcloud's: 8px for controls
and 12px for containers; the portal's own radii MUST be 6px and 8px. `token-sets.json` MUST name
the set `Zuidwaard Installatietechniek` on the `nldesign` design system with primary colour
#243B6B, background colour #F5F6F8, a logo, a dark logo and a favicon, and no licence.

#### Scenario: The manifest matches the file
@e2e exclude covered by tests/vitest/zuidwaardTokenSet.spec.js::is an unrestricted nldesign set with the primary, the workspace colour and both logos and tests/vitest/zuidwaardTokenSet.spec.js::ships the four logos, each a self-contained SVG (vitest)
- GIVEN the shipped `zuidwaard` entry and `css/tokens/zuidwaard.css`
- WHEN the primary and the workspace colour are compared
- THEN the manifest's primary MUST equal `--nldesign-color-primary`
- AND its background MUST equal the content surface token
- AND each logo it names MUST exist as a self-contained SVG

#### Scenario: The sun paints nothing interactive
@e2e exclude covered by tests/vitest/zuidwaardTokenSet.spec.js::uses navy for actions and keeps the sun as the accent, never a button (vitest)
- GIVEN the light token file
- WHEN every token whose name says button, link, primary or focus is read
- THEN none MUST carry #F28C28

### Requirement: The Sun Line Runs Along The Top
The set MUST declare the brand stripe as sun, navy, navy in the ratio 1 : 2 : 1, 6px high, with a
gradient image that is a quarter sun and three quarters navy. Its layout defaults MUST turn on the
light workplace, the stripe on the top edge, a 264px navigation, the rail selected entry (board
zuidwaard/Sidebar: a 3px navy rail on the light tint, corners 6px, the label in 600) and the
workplace header. An administrator's stored choice MUST win.

#### Scenario: The layout block
@e2e exclude covered by tests/vitest/zuidwaardTokenSet.spec.js::carries the light layout, the sun line along the top of the bar, a 264px navigation, the rail entry and the workplace bar as its layout defaults (vitest)
- GIVEN the shipped `zuidwaard` entry
- WHEN its `layout` block is read
- THEN it MUST be `light`, stripe on, edge `top`, 264px, `rail`, `workplace`

### Requirement: Every Text Pair Reaches AA
Every text and background pair the set names MUST reach 4.5:1 in light and in both dark scopes:
text, muted text, links, the status colours and the accent text on a card and on the workspace;
the primary button label; the primary on its wash; the header text; the selected navigation label
on Nextcloud 34's wash and on the solid fill of 32 and 33; the badge number on the sun; each status
pill label and each of the seven hue texts on its tint; the accent text on the accent tint and the
attention text on the attention ground. A control border MUST reach 3:1 against a card. The
figures the token file header states MUST be the measured ones.

#### Scenario: Light and dark pairs
@e2e exclude Computed from the token files: tests/vitest/zuidwaardTokenSet.spec.js resolves the cascade and computes each ratio
- GIVEN the light file, and the generated dark file with the overrides on top, per dark scope
- WHEN each named pair is measured
- THEN no pair MUST fall below its minimum

#### Scenario: The header's figures are measured
@e2e exclude Computed from the token files: tests/vitest/zuidwaardTokenSet.spec.js
- GIVEN the ratios the header of `css/tokens/zuidwaard.css` names
- WHEN each is computed from the colours
- THEN it MUST equal the stated figure, rounded to two places

### Requirement: The Dark Workspace Sits Below The Cards And Keeps The Sun
In the dark the page background MUST be dark, the content surface MUST NOT be lighter than the
cards on it, and the count badge MUST stay the sun with ink on it. The page, its text and the
content surface come from the generated dark file (`css/tokens/dark/zuidwaard.css`), so they keep
up with the light file on their own; `css/token-overrides/zuidwaard.css` MUST set only the sun
badge for the two dark scopes, MUST outrank the generated dark file that loads after it, and MUST
declare no colour of its own outside a dark scope. The generated dark file MUST name the hash of
the current light file.

#### Scenario: The dark page is dark
@e2e exclude read from the set's files; tests/vitest/zuidwaardTokenSet.spec.js (vitest, 'the dark workspace') asserts the two badge tokens per dark scope and nothing else, no colour literal outside them, the generated workspace surface darker than #171717, and the badge rule outranking the generated file.
- GIVEN the set's overrides file and its generated dark file
- WHEN their rules are read
- THEN each dark scope of the overrides file MUST set the two badge tokens, and nothing else
- AND the generated dark file MUST give the content surface (and the plain background) a colour
  darker than #171717, Nextcloud's dark main background the cards are drawn in, so the cards stay
  lighter than the ground they sit on

#### Scenario: The dark variant is fresh
@e2e exclude covered by tests/vitest/zuidwaardTokenSet.spec.js::is generated from the current light file (vitest)
- GIVEN `css/tokens/dark/zuidwaard.css`
- WHEN its header's sha256 is compared with the light file
- THEN they MUST match

### Requirement: The Login Card Shows The Wordmark
The login card MUST draw the logo 196 by 56 pixels, 22px from the top, with the same selectors
and importance as the NL Design rule it overrides. The grey emblem MUST be the login watermark.

#### Scenario: The logo box
@e2e exclude read from the stylesheets, not the page; tests/vitest/zuidwaardTokenSet.spec.js (vitest, 'the logo on the login card') reads the NL Design rule for `#body-login .guest-box.login-box::after` with postcss and the set's tokens, and asserts the box and its fit to the artwork's viewBox.
- GIVEN the NL Design rule for `#body-login .guest-box.login-box::after`, which sizes the box from
  the `--thematiq-login-logo-*` tokens (the set no longer repeats the rule, so its selectors and
  importance are the base rule's by construction)
- WHEN the set's tokens are read
- THEN the box MUST be 196 by 56 at 22px, which holds the 281 by 80 artwork

### Requirement: Source Sans 3 Is Served
The set MUST name Source Sans 3 first, and `css/fonts.css` MUST serve it in 400, 600 and 700
from the app's own files under the SIL Open Font License.

#### Scenario: The weights the boards use are served
@e2e exclude covered by tests/vitest/zuidwaardTokenSet.spec.js::css/fonts.css serves Source Sans 3 in 400, 600 and 700 from the app, under the OFL (vitest)
- GIVEN `css/fonts.css`
- WHEN its Source Sans 3 faces are read
- THEN the weights MUST be 400, 600 and 700 and each file MUST exist

### Requirement: The Copy Is Dutch First, Plain
Every login, 404 and app-menu string of the entry MUST carry `nl` then `en`, both non-empty, in
the "je" register, with no em-dash.

#### Scenario: A string of the entry
@e2e exclude covered by tests/vitest/zuidwaardTokenSet.spec.js::speaks Dutch first and English second on the login card, the 404 and the app menu (vitest)
- GIVEN the login title and subtitle, the SSO label, the 404 title and text and the app-menu hint
- WHEN each is read
- THEN its keys MUST be `nl`, `en` in that order and neither MUST contain an em-dash or address the reader as "u"

### Requirement: The Create Menu Names The Company's Objects
The set's `app_menu` block MUST carry `create_items` in the order of board zuidwaard/CreateMenu: the
open app's own action first, then Nieuwe lead (`/apps/pipelinq/`), Nieuwe klus (`/apps/planninq/`),
Nieuwe factuur (`/apps/shillinq/`), Nieuwe afspraak (`/apps/calendar/`), Nieuwe e-mail (`/apps/mail/`),
Nieuw document (the `document` kind) and Nieuw contact (`/apps/contacts/`). Every page entry MUST name
its app, so it stays away where that app is not in the person's navigation. Every label MUST carry
`nl` then `en`, and every glyph MUST be an outline (a `path` with a `stroke`).

#### Scenario: The entries of the set
@e2e exclude covered by tests/vitest/zuidwaardTokenSet.spec.js (zuidwaard: the create menu names the company's objects, all five tests) (vitest)
- GIVEN the zuidwaard entry in token-sets.json
- WHEN its `app_menu.create_items` are read
- THEN they MUST be eight, the first the own action and the rest the seven labels above in that order, each page entry with its `app` and `href`, each label `nl` then `en`, each with a stroked path
