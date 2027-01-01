# frankendesk-token-set Specification

## Purpose

La Frankendesk (`frankendesk`) is Conduction's own brand on the La Suite look. It runs on the
`lasuite` design system, keeps every value of the `lasuite` token set, and adds two things the
`lasuite` set may not or does not carry: the original La Frankendesk mark as its logo, and a
public-portal layer (footer, hero, cards, rhythm) for a portal that renders with the set.

This spec states what the set changes over its parent and why, how a page loads it, and the
contrast it must reach. It builds on `lasuite-stack` (the bundle), `token-sets` (the manifest),
`app-token-set-selection` (the logo layer) and `dark-mode` (the generated dark variant).

## Requirements

### Requirement: La Frankendesk is the lasuite set plus a declared delta

The `frankendesk` entry in `token-sets.json` MUST declare `design_system: "lasuite"` and
`extends: "lasuite"`. `css/tokens/frankendesk.css` MUST declare every custom property that
`css/tokens/lasuite.css` declares. Every one that is not a colour, the font family or a border radius MUST have
the parent's value. The colours MUST follow the v2 "tricolore" record (design-system
`screens-src/frankendesk/tokens/frankendesk-v2.css`): primary and link bleu France `#000091`, hover `#1212ff`,
text `#161616`, muted `#666666`, hairline `#dddddd`, the DSFR status colours, focus `#0a76f6`; the manifest's
`theming.primary_color` MUST be `#000091` and `background_color` `#F6F6F6`. Every radius MUST be `0`. The font
stack MUST start with self-hosted Public Sans and MUST NOT name Marianne. The set MUST redirect the lasuite ramp
steps the bundle reads, so the bridge resolves to the same colours.

#### Scenario: The set carries every lasuite token
@e2e exclude covered by tests/vitest/frankendeskTokenSet.spec.js::resolves every token of its parent, from the chain or in its own colours (vitest)
- GIVEN `css/tokens/lasuite.css` and `css/tokens/frankendesk.css`
- WHEN every custom property of the parent is looked up in the set
- THEN each one MUST be declared there
- AND each one that is not a colour, font family or radius MUST have the parent's value

#### Scenario: The set wears the tricolore
@e2e exclude the values are read from the token files and resolved through the cascade in vitest, not from a rendered page; vitest tests/vitest/frankendeskTokenSet.spec.js::wears the tricolore record and tests/vitest/frankendeskTokenSet.spec.js::redirects the lasuite ramp so the bundle bridge derives the tricolore
- GIVEN `frankendesk` is the active token set
- WHEN the bundle bridge's colour mappings are resolved with the set loaded after it
- THEN `--lasuite-color-brand-650` and `-550` MUST resolve to `#000091`
- AND each bridge colour the set declares MUST resolve to the set's value, except the dark border

#### Scenario: Public Sans, square corners
@e2e exclude the values are read from the token files and resolved through the cascade in vitest, not from a rendered page; vitest tests/vitest/frankendeskTokenSet.spec.js::sets every corner square and tests/vitest/frankendeskTokenSet.spec.js::sets body copy in self-hosted Public Sans and never names Marianne
- GIVEN `frankendesk` is the active token set
- WHEN `--nldesign-font-family`, `--nldesign-body-font-family` and `--lasuite-font-family` are read
- THEN each MUST start with `'Public Sans'` and none MUST contain `Marianne`
- AND the override file MUST declare the 400, 500 and 700 faces from `css/fonts/`
- AND every `--nldesign-border-radius*` token MUST be `0`

### Requirement: The renderer loads La Frankendesk as one self-contained file

`extends` is a load instruction (token-set-inheritance). A page with `frankendesk` active MUST load
the `lasuite` design-system stylesheets in the order `design-systems.json` declares, then
`tokens/lasuite`, `tokens/frankendesk`, `token-overrides/frankendesk`, then `tokens/dark/lasuite`
and `tokens/dark/frankendesk` when dark variants are on. The set file carries only what differs
from `lasuite`, and the parent's tokens come first in the cascade.

#### Scenario: Selecting frankendesk loads the lasuite bundle and one token file

@e2e tests/e2e/spec-coverage/frankendesk-token-set.spec.ts
- GIVEN an administrator has applied the `frankendesk` token set
- WHEN an authenticated page renders
- THEN the Thematiq stylesheets MUST include, in this order, every `lasuite` bundle stylesheet,
  `tokens/lasuite`, `tokens/frankendesk`, `token-overrides/frankendesk`, `tokens/dark/lasuite`
  and `tokens/dark/frankendesk`
- AND `tokens/lasuite` MUST be loaded once, before `tokens/frankendesk`

### Requirement: The public-portal layer

The set MUST declare the surfaces a public portal reads and the parent does not: a dark footer
(`--nldesign-color-footer-background` `#161616` with white `--nldesign-color-footer-text`), the hero
foregrounds (`--nldesign-hero-title-color`, `--nldesign-hero-body-color`) for a hero band painted
in the primary colour, and the `--frankendesk-*` geometry and colour tokens for chrome, cards,
rhythm and the footer's brand column, headings, links and legal bar. Card body copy MUST use
`--frankendesk-card-body-color` (`#666666`, 5.74:1 on white) and not the parent's muted grey
`#75758a`, which measures 4.499:1 on white and fails AA by a thousandth. Cards are square and flat:
`--frankendesk-card-radius` is `0`. Spacing values MUST sit on
Cunningham's 8px grid. These tokens are inert inside Nextcloud: nothing in the Nextcloud shell
paints them, so they change nothing there.

#### Scenario: The delta declares the portal surfaces
@e2e exclude the values are read from the token files and resolved through the cascade in vitest, not from a rendered page; vitest tests/vitest/frankendeskTokenSet.spec.js::declares the portal surfaces the spec names (card radius, card body colour, footer)

- GIVEN `frankendesk` is the active token set
- WHEN the portal-layer tokens are resolved on `:root`
- THEN `--nldesign-color-footer-background` MUST resolve to a colour with relative luminance below
  0.05
- AND `--nldesign-color-footer-background` MUST be `#161616`
- AND `--frankendesk-card-radius` MUST be `0`
- AND `--frankendesk-card-body-color` MUST resolve to `#666666`

### Requirement: The La Frankendesk logo replaces the Nextcloud mark

The set MUST ship `img/logos/frankendesk.svg`, named by `theming.logo` in the manifest and listed in
`img/ICONS.md`. It is Conduction's own original mark, not a La Suite or French-state logo, so the
`lasuite-stack` rule that keeps the `lasuite` set's logo slot empty does not apply to it.
`--nldesign-logo-url` in the token file MUST point at that file relative to `css/tokens/`.

On the header, `LogoLayerService` MUST find the shipped file and declare the absolute logo url plus
the three `--nldesign-header-logo-*` variables (#968), so the shared lasuite element overrides show
the image instead of the brand-coloured Nextcloud mask. `css/token-overrides/frankendesk.css`, which
loads after them, MUST also show the image with no mask and a transparent fill, because the mark is
two-tone and a single-colour mask would flatten it.

In dark mode the header MUST show `img/logos/frankendesk-dark.svg`, named by `theming.logo_dark`.
It is the light mark with only the stitches and neck bolts recoloured from `#111111` (1.03:1 on the
dark header `#141414`) to `#c8c8d0`, which reaches at least 3:1 there; every other shape and colour
is unchanged. The generated dark file names it as a relative url, which resolves against the
stylesheet that uses it and so breaks from `css/token-overrides/`, and `--nldesign-header-logo-image`
is substituted on `:root`. So `LogoLayerService::darkLayer()` MUST restate both
`--nldesign-logo-url` and `--nldesign-header-logo-image` as the absolute dark url, in both dark
scopes, in an inline layer emitted after the dark file. A set ships a dark logo as
`img/logos/<set>-dark.<ext>`, which is also what its `logo_dark` names.

#### Scenario: The header shows the La Frankendesk mark unmasked
@e2e exclude the values are read from the token files and resolved through the cascade in vitest, not from a rendered page; vitest tests/vitest/frankendeskTokenSet.spec.js::shows the logo unmasked through %s and tests/vitest/frankendeskTokenSet.spec.js::points --nldesign-logo-url at that file, relative to css/tokens/

- GIVEN `frankendesk` is the active token set
- WHEN an authenticated page renders
- THEN the computed `background-image` of `#header .logo` MUST be a url ending in
  `img/logos/frankendesk.svg`, and that url MUST be served as an SVG
- AND its computed `mask-image` MUST be `none`
- AND its computed `background-color` MUST be transparent

#### Scenario: The header shows the dark mark in dark mode

@e2e tests/e2e/spec-coverage/frankendesk-token-set.spec.ts
- GIVEN `frankendesk` is the active token set
- WHEN the page is in dark mode, by OS preference or by an explicit dark theme
- THEN the computed `background-image` of `#header .logo` MUST end in
  `img/logos/frankendesk-dark.svg`, and that url MUST be served as an SVG
- AND its computed `mask-image` MUST be `none`
- AND back in light mode it MUST end in `img/logos/frankendesk.svg` again

### Requirement: Every foreground of the set reaches WCAG AA in light and dark

Every foreground the set names MUST reach 4.5:1 on the surface it sits on, with a translucent
foreground composited over that surface first: body text and links (and link hover) on the page,
primary text on the primary fill, header text on the header, navigation links on the navigation,
the hero title and body on the primary fill, card headings and body on the card, and the footer
text, wordmark, brand line, headings, links, legal line, legal links and social icons on the footer.
This MUST hold in light mode and in both scopes of the generated dark variant: the
`@media (prefers-color-scheme: dark)` block and the explicit `body[data-themes*=dark]` block, which
MUST declare the same values.

In dark mode the footer MUST stay a dark band. The dark generator leaves a band whose surface is
already as dark as a dark page out of the dark variant (`DarkPaletteService::DARK_BANDS`), so the
footer keeps its light values, surface and text together; inverting it had produced a `#cbcbd6`
footer under a `#9e9e9e` label (1.67:1, thematiq#1021). The hero foregrounds and the semantic link
colour and its hover are repaired against their surfaces like the other control pairs.

#### Scenario: Light mode text reaches AA
@e2e exclude the values are read from the token files and resolved through the cascade in vitest, not from a rendered page; vitest tests/vitest/frankendeskTokenSet.spec.js::light: %s on %s clears 4.5:1

- GIVEN `frankendesk` is the active token set and the page is in light mode
- WHEN each foreground/surface pair above is resolved on the page
- THEN each pair MUST measure at least 4.5:1

#### Scenario: Dark mode text reaches AA in both dark scopes
@e2e exclude the values are read from the token files and resolved through the cascade in vitest, not from a rendered page; vitest tests/vitest/frankendeskTokenSet.spec.js::declares the same dark values in both dark scopes and tests/vitest/frankendeskTokenSet.spec.js::dark (OS preference): %s on %s clears 4.5:1 and tests/vitest/frankendeskTokenSet.spec.js::dark (explicit choice): %s on %s clears 4.5:1

- GIVEN `frankendesk` is the active token set
- WHEN the page is in dark mode by OS preference, and again by an explicit dark theme
- THEN each foreground/surface pair above MUST measure at least 4.5:1 in both

#### Scenario: The footer stays a dark band in dark mode
@e2e exclude the values are read from the token files and resolved through the cascade in vitest, not from a rendered page; vitest tests/vitest/frankendeskTokenSet.spec.js::keeps the footer a dark band in dark mode instead of inverting it

- GIVEN `frankendesk` is the active token set and the page is in dark mode
- WHEN `--nldesign-color-footer-background` and `--nldesign-color-footer-text` are resolved on `body`
- THEN the footer background MUST have relative luminance below 0.05
- AND the footer text MUST measure at least 4.5:1 on it

### Requirement: La Frankendesk wears its boards
The set's `layout` block MUST name the light workplace, the `hairline` header style, a 264px
navigation and the soft entry, and no brand stripe. Its `login` block MUST carry the board's copy in
Dutch and English, with the SSO label "Inloggen met je account" / "Sign in with your account", the
helper line "via Keycloak" and the six parts of the workplace. `css/token-overrides/frankendesk.css`
MUST draw the login card (440px, a 1px line, 4px corners, a light shadow, the dashed violet seam at
its top and as the divider, the SSO button violet and the password button outlined), the workplace
(ground #f4f4f8, flat white cards with hairlines, 4px navigation rows, grey counters, the seam above
the navigation's foot) and the dark mode of the SignInDark board (page #1c1c24, card #24242e, field
#2d2d39, links and focus #b4b1f7) in both dark scopes, starting at `:root` so it outranks the
generated dark file. Every text pair it introduces MUST reach 4.5:1 and every control edge 3:1. The
set MUST ship `img/logos/frankendesk-emblem-grey.svg` for the login watermark.

#### Scenario: The surfaces reach AA in light and dark
@e2e exclude covered by tests/vitest/frankendeskTokenSet.spec.js::declares the same dark values in both dark scopes and the per-scope text pair cases that follow it (vitest)
- GIVEN `css/token-overrides/frankendesk.css`
- WHEN its light values and its dark values are measured
- THEN every text pair MUST clear 4.5:1 and the field edge and the button outline 3:1
- AND both dark scopes MUST declare the same values

### Requirement: La Frankendesk's emblem reads in both schemes
The header MUST draw the set's emblem in the light scheme and its white variant (`img/logos/frankendesk-emblem-white.svg`)
in both dark scopes, 34 by 30px. The shipped dark logo and dark emblem MUST draw no ink under 3:1 on the dark bar or
page, other than the stitch drawn on the frames.

#### Scenario: The dark bar draws the white emblem
@e2e exclude covered by tests/vitest/frankendeskWorkplace.spec.js::draws the emblem alone 41 by 36, the name 17px bold (vitest); also tests/vitest/frankendeskWorkplaceBar.spec.js::Scenario: The dark bar draws the white emblem, both dark scopes name frankendesk-emblem-white.svg
- GIVEN the system dark preference scope of `css/token-overrides/frankendesk.css`
- WHEN `--frankendesk-workplace-emblem` is read
- THEN it MUST name `frankendesk-emblem-white.svg`
- AND both brand rules MUST draw it before `--nldesign-emblem-url`

#### Scenario: The dark logo reads on dark
@e2e exclude covered by tests/vitest/frankendeskTokenSet.spec.js::draws every fill but the cut-out at 3:1 or more on #141414, #1e1e1e and #161616 (vitest)
- GIVEN `img/logos/frankendesk-dark.svg`
- WHEN its fills are measured on `#141414`, `#1e1e1e` and `#161616`
- THEN each MUST reach 3:1

### Requirement: La Frankendesk focuses with one ring
With the `frankendesk` set active, every focused link, button and field MUST show no outline and one 2px ring in
`--nldesign-focus-ring-color` (`#0a76f6` in light and dark) outside a 2px gap in the card colour.

#### Scenario: The ring
@e2e exclude the values are read from the token-override sheet, not from a rendered page; vitest tests/vitest/frankendeskWorkplaceBar.spec.js::Scenario: The ring, focus-visible draws a 2px card ring and a 4px ring in the focus colour
- GIVEN `css/token-overrides/frankendesk.css`
- WHEN the `:focus-visible` rule is read
- THEN its box-shadow MUST be `0 0 0 2px var(--frankendesk-workplace-card), 0 0 0 4px var(--nldesign-focus-ring-color, #0a76f6)`

### Requirement: La Frankendesk's workplace layer wears the tricolore
`css/token-overrides/frankendesk.css` MUST set the workplace roles to the v2 record in light and in both dark
scopes, MUST draw the tricolore band (`--frankendesk-workplace-band`: the blue, the hairline and the red in three
equal parts, 4px) over the top of the bar, the sign-in card, the navigation's foot and the apps menu's group
divider, MUST draw the bar 68px with the row under the band, and MUST restate `--lasuite-font-family` with Public
Sans first and without Marianne.

#### Scenario: The bar opens with the band
@e2e exclude the values are read from the token-override sheet, not from a rendered page; vitest tests/vitest/frankendeskWorkplaceBar.spec.js::Scenario: The bar opens with the band, the header ::after draws the band from the top edge and the header is 68px
- GIVEN `css/token-overrides/frankendesk.css`
- WHEN the `#header::after` rule is read
- THEN it MUST draw `--frankendesk-workplace-band` from the bar's top edge, `--frankendesk-workplace-band-height` high
- AND `--header-height` MUST be 68px with the bar padded by the band's height

#### Scenario: The dark scheme follows the DSFR dark
- GIVEN the system dark preference scope
- WHEN the workplace roles are read
- THEN the ground MUST be `#161616`, the card `#1e1e1e`, the link and button `#8585f6`
- AND the button text `#000091` MUST reach 4.5:1 on the button

@e2e exclude covered by tests/Unit/FrankendeskDarkSchemeTest.php::testBothDarkScopesGiveTheWorkplaceRolesTheDsfrDarkValues and ::testTheDarkButtonTextReachesFourPointFiveToOne (phpunit, both dark scopes)

#### Scenario: Other sets are unchanged
@e2e exclude a property of which files load, not of a page; covered by tests/vitest/frankendeskOtherSetsUnchanged.spec.js::is in the chain of no other set, so its override file loads only when it is applied and tests/vitest/frankendeskOtherSetsUnchanged.spec.js::is read by no stylesheet that every set loads (vitest)
- GIVEN any set other than `frankendesk`
- WHEN a page loads
- THEN none of these rules MUST apply

### Requirement: La Frankendesk's top bar shows the emblem and the workplace name
With the `frankendesk` set active, the brand block at the start of the top bar (thematiq's own and the apps'
brand bar) MUST draw the set's emblem without the wordmark, 36px high as board Header's image, and the line above the app's name MUST
be the theming name. The rules MUST be in `css/token-overrides/frankendesk.css`.

#### Scenario: The logo is the emblem alone
@e2e exclude covered by tests/vitest/frankendeskWorkplace.spec.js::draws the emblem alone 41 by 36, the name 17px bold (vitest); also tests/vitest/frankendeskWorkplaceBar.spec.js::Scenario: The logo is the emblem alone, the brand ::before is 41px by 36px and draws the emblem before the set logo
- GIVEN `css/token-overrides/frankendesk.css`
- WHEN the brand block logo rules are read
- THEN both `::before` rules MUST draw the set's emblem (`--nldesign-emblem-url`) 41px wide and 36px high

#### Scenario: The caption is the theming name
@e2e exclude the values are read from the token-override sheet, not from a rendered page; vitest tests/vitest/frankendeskWorkplaceBar.spec.js::Scenario: The caption is the theming name, the sheet never sets the caption to the slogan
- GIVEN `css/token-overrides/frankendesk.css`
- WHEN the sheet is read
- THEN it MUST NOT set `--thematiq-brand-caption: slogan`

#### Scenario: Other sets keep their brand block
@e2e exclude a property of which files load, not of a page; covered by tests/vitest/frankendeskOtherSetsUnchanged.spec.js::is in the chain of no other set, so its override file loads only when it is applied and tests/vitest/frankendeskOtherSetsUnchanged.spec.js::is read by no stylesheet that every set loads (vitest)
- GIVEN any set other than `frankendesk`
- WHEN a page with the top bar loads
- THEN its logo and caption MUST look as before

### Requirement: La Frankendesk's apps menu follows board AppMenu
With the `frankendesk` set active, the apps menu MUST show one section headed "Apps" with the installed apps in the board's order, each with the board's name and one-line purpose, the drag hint beside the heading, the external systems under "Systemen van het bureau" always open, and "Appmenu instellen" with the count of apps and systems in the footer.

#### Scenario: The set's block resolves to the board's texts
@e2e exclude covered by tests/Unit/Service/AppMenuServiceTest.php::testFrankendeskShipsTheBoardsMenu (phpunit)
- GIVEN the `frankendesk` set and the language nl
- WHEN the menu is resolved
- THEN the first group MUST be titled "Apps" and start with launchpad as "Vandaag", `hintPlace` MUST be "title", `externalTitle` "Systemen van het bureau", `externalOpen` true and `settingsLabel` "Appmenu instellen"

#### Scenario: Other sets keep their menu
@e2e tests/e2e/spec-coverage/frankendesk-apps-menu-cards.spec.ts
- GIVEN any set other than `frankendesk`
- WHEN the menu is resolved
- THEN it MUST be the same as before

### Requirement: La Frankendesk apps menu follows the AppMenu board
With the `frankendesk` set active, the workplace apps menu MUST draw every app as a card: a 1px hairline, square
corners, 14px 10px 12px inside, a 44px square icon ground with a 26px outline glyph over the name (15px medium) and the
purpose line (12px muted), centred, the cards 8px apart in a 760px panel with square corners. The open app MUST be
light violet under a violet edge with a white icon ground. The external systems MUST sit under a 2px dashed seam.
The rules MUST be in `css/token-overrides/frankendesk.css` and the glyphs in the set's `app_menu.app_icons`.

#### Scenario: Apps are cards
@e2e tests/e2e/spec-coverage/frankendesk-apps-menu-cards.spec.ts
- GIVEN `css/token-overrides/frankendesk.css`
- WHEN the app tile rules are read
- THEN a tile MUST be a column with 14px 10px 12px padding, a 1px line, square corners and a 44px icon ground

#### Scenario: Every app has its board glyph
@e2e exclude covered by tests/vitest/frankendeskWorkplace.spec.js::gives every app of the set its board glyph as a 1.6 outline (vitest)
- GIVEN the frankendesk set's `app_menu`
- WHEN its groups are read
- THEN every app id MUST have an `app_icons` entry with stroke 1.6

#### Scenario: The bell glyph is in the text colour
@e2e tests/e2e/spec-coverage/frankendesk-workplace-chrome.spec.ts
- GIVEN `css/token-overrides/frankendesk.css`
- WHEN the bell icon rule is read
- THEN its colour MUST be the set's text token

#### Scenario: Other sets keep their menu (la Frankendesk apps menu follows the AppMenu board)
@e2e exclude covered by tests/Unit/Service/CssInjectionServiceTest.php::testASetWithoutElementOverridesLoadsNothingExtra (phpunit): the rules live only in css/token-overrides/frankendesk.css, which never loads for another set
- GIVEN any set other than `frankendesk`
- WHEN the apps menu opens
- THEN its panel, tiles and bell MUST look as before

### Requirement: La Frankendesk draws board Header's brand block on a board-look app
With the `frankendesk` set active, a CnBrandBar in the top bar MUST hide its emblem and draw the set logo 151 by 30px, the caption 12px in `--frankendesk-workplace-subtle` and the name 17px semibold.

#### Scenario: The brand bar follows the board
- GIVEN `css/token-overrides/frankendesk.css`
- WHEN the brand bar rules are read
- THEN the emblem MUST be hidden, the wordmark 151 by 30px, the name 17px

#### Scenario: Other sets keep their brand bar
@e2e exclude covered by tests/vitest/setScopedBoardRules.spec.js::no shared stylesheet reads a --%s- token, so every other set keeps its look (vitest) and tests/Unit/Service/CssInjectionServiceTest.php::testASetWithoutElementOverridesLoadsNothingExtra (phpunit)
- GIVEN any set other than `frankendesk`
- WHEN a board-look app loads
- THEN its brand bar MUST look as before

### Requirement: La Frankendesk widget titles are semibold
With the `frankendesk` set active, the title of a widget card MUST take its weight from
`--frankendesk-card-heading-weight` (600) and MUST be tracked at -0.01em. The rule MUST be in
`css/token-overrides/frankendesk.css`, so no other set's widget titles change.

#### Scenario: The widget title reads the card heading weight
@e2e exclude covered by tests/vitest/frankendeskWorkplace.spec.js::takes its weight from the card heading token (vitest)
- GIVEN `css/token-overrides/frankendesk.css`
- WHEN the rule for `.cn-widget-wrapper__title` is read
- THEN its `font-weight` MUST read `--frankendesk-card-heading-weight`

#### Scenario: Other sets keep their widget titles
@e2e exclude covered by tests/vitest/setScopedBoardRules.spec.js::no shared stylesheet reads a --%s- token, so every other set keeps its look (vitest) and tests/Unit/Service/CssInjectionServiceTest.php::testASetWithoutElementOverridesLoadsNothingExtra (phpunit)
- GIVEN any set other than `frankendesk`
- WHEN a dashboard loads
- THEN the widget title weight MUST be the one the shared wrapper or that set declares

### Requirement: La Frankendesk draws the list views as the joined group of board DqCases
With the `frankendesk` set active and the board look on, quick-filter tabs and saved-view chips MUST be 36px buttons
joined in one row under a 1px `--frankendesk-workplace-control-edge`, the outer corners 4px, 14px medium; the chosen
one MUST be `--frankendesk-workplace-active` with `--frankendesk-workplace-link` words and edge; their counts MUST NOT
show; the index page's primary header button MUST be 40px with square corners and 15px words.

#### Scenario: The views follow the board
@e2e exclude covered by tests/vitest/frankendeskWorkplace.spec.js::joins the views into 36px buttons under the control edge, the chosen one violet and tests/vitest/frankendeskWorkplace.spec.js::draws the create button 40px, square, with 15px words (vitest)
- GIVEN `css/token-overrides/frankendesk.css`
- WHEN the list page rules are read
- THEN the views MUST be 36px, the chosen one in the link blue on the soft active fill, the create button 40px with square corners

#### Scenario: Other sets keep the board look's chips
@e2e tests/e2e/spec-coverage/frankendesk-other-sets-board-looks.spec.ts
- GIVEN any set other than `frankendesk`
- WHEN a list page loads
- THEN its chips MUST look as before

### Requirement: La Frankendesk list tables follow the board
With the `frankendesk` set active, a data table's head MUST follow board v2 (`.f-th`): 12px bold in
`--frankendesk-workplace-text` with no fill of its own (transparent) under a 1px
`--frankendesk-workplace-field-edge`, padded 10px 14px; its cells MUST be padded 12px 14px under a 1px
`--frankendesk-workplace-hover` rule; the row title MUST be medium; and the page title MUST be bold
(v2 tricolore, `.f-h`).
The rules MUST be in `css/token-overrides/frankendesk.css`.

#### Scenario: The table head and cells follow the board

@e2e exclude stylesheet rule, no page of its own; covered by tests/vitest/frankendeskTableBoardV2.spec.js (vitest)

- GIVEN `css/token-overrides/frankendesk.css`
- WHEN the data table rules are read
- THEN the head MUST be 12px, weight 700, in the text colour with no fill, and the cells MUST be padded `12px 14px`

#### Scenario: Other sets keep their tables
@e2e exclude covered by tests/vitest/setScopedBoardRules.spec.js::no shared stylesheet reads a --%s- token, so every other set keeps its look (vitest) and tests/Unit/Service/CssInjectionServiceTest.php::testASetWithoutElementOverridesLoadsNothingExtra (phpunit)
- GIVEN any set other than `frankendesk`
- WHEN a list page loads
- THEN its table MUST look as before

### Requirement: La Frankendesk header parts follow the Header board
With the `frankendesk` set active, the header's app name MUST be 17px bold (700), the organisation 12px in
`--frankendesk-workplace-subtle`, the bell MUST have square (0) corners and the text colour, and the user chip's
name MUST be weight 500 with the avatar's initials in `--frankendesk-workplace-link` on
`--frankendesk-workplace-active`. The rules MUST be in `css/token-overrides/frankendesk.css`.

#### Scenario: The header parts follow the board
@e2e exclude covered by tests/Unit/FrankendeskWorkplaceSheetTest.php::testTheHeaderPartsDeclareTheBoardValues (phpunit)
- GIVEN `css/token-overrides/frankendesk.css`
- WHEN the header rules are read
- THEN they MUST declare the values above

#### Scenario: Other sets keep their header
@e2e exclude a property of which files load, not of a page; covered by tests/vitest/frankendeskOtherSetsUnchanged.spec.js::is in the chain of no other set, so its override file loads only when it is applied and tests/vitest/frankendeskOtherSetsUnchanged.spec.js::is read by no stylesheet that every set loads (vitest)
- GIVEN any set other than `frankendesk`
- WHEN a page loads
- THEN its header MUST look as before

### Requirement: La Frankendesk header starts 24px in
With the `frankendesk` set active on a screen wider than 512px, the header's logo MUST stand 24px from the
window's start edge, as board Header pads it. A phone MUST keep the workplace header's own start padding.

#### Scenario: The bar pads 24px at its start
@e2e exclude covered by tests/Unit/FrankendeskHeaderSheetTest.php::testTheBarStartsTwentyFourPixelsInOnWideScreens (phpunit)
- GIVEN `css/token-overrides/frankendesk.css`
- WHEN the header rule is read
- THEN `#header` MUST have `padding-inline-start: 24px` inside `@media (min-width: 513px)`

#### Scenario: Other sets keep their bar
@e2e exclude a property of which files load, not of a page; covered by tests/vitest/frankendeskOtherSetsUnchanged.spec.js::is in the chain of no other set, so its override file loads only when it is applied and tests/vitest/frankendeskOtherSetsUnchanged.spec.js::is read by no stylesheet that every set loads (vitest)
- GIVEN any set other than `frankendesk`
- WHEN a signed-in page loads
- THEN the header's start padding MUST be as before

### Requirement: La Frankendesk follows La Suite's contextual roles
With the `frankendesk` set active, muted text MUST be #666666 in the light scheme, navigation counters MUST be 22px pills, the data grid head MUST be 12px bold in the text colour without a fill, every focused link, button and field MUST show La Suite's ring instead of an outline, and the dark scheme MUST use the DSFR dark surfaces of the workplace layer.

#### Scenario: The light roles follow the boards
@e2e exclude covered by tests/vitest/frankendeskBoardRoles.spec.js (vitest, seen failing with the counter height, the focus outline and the emblem width changed)
- GIVEN `css/token-overrides/frankendesk.css`
- WHEN its light workplace variables and its counter, table head and focus rules are read
- THEN muted and subtle MUST be #666666, the counter 22px high and drawn as a pill (a 9999px radius), the head 12px/700 with a transparent fill, and the focus rule `outline: none` with the two-step ring

#### Scenario: The dark scopes use the DSFR dark surfaces
- GIVEN the dark scopes of `css/token-overrides/frankendesk.css`
- WHEN the workplace variables are read
- THEN ground MUST be #161616, card #1e1e1e, field #242424, line #3a3a3a, link #8585f6 and muted #929292

@e2e exclude covered by tests/Unit/FrankendeskDarkSchemeTest.php::testBothDarkScopesGiveTheWorkplaceRolesTheDsfrDarkValues and ::testBothDarkScopesGiveTheSurfaceRolesTheDsfrDarkValues (phpunit, all six values in both dark scopes) and tests/vitest/frankendeskWorkplace.spec.js::keeps the DSFR dark values of the v2 SignInDark board (vitest)

#### Scenario: Other sets keep their look
@e2e exclude a property of which files load, not of a page; covered by tests/vitest/frankendeskOtherSetsUnchanged.spec.js::is in the chain of no other set, so its override file loads only when it is applied and tests/vitest/frankendeskOtherSetsUnchanged.spec.js::is read by no stylesheet that every set loads (vitest)
- GIVEN any set other than `frankendesk`
- WHEN a page loads
- THEN its counters, table head, focus and colours MUST look as before

### Requirement: La Frankendesk navigation rows follow the Sidebar board
With the `frankendesk` set active, an app navigation entry MUST be at least 40px high, 12px in from its start, with a
20px icon 12px from a 15px label; an entry that is not current MUST be in `--frankendesk-workplace-text`;
a group caption MUST be 12px bold (700) capitals tracked 0.04em, in `--frankendesk-workplace-subtle`. The rules MUST be in
`css/token-overrides/frankendesk.css`.

#### Scenario: An entry follows the board
@e2e tests/e2e/spec-coverage/frankendesk-navigation-rows.spec.ts
- GIVEN `css/token-overrides/frankendesk.css`
- WHEN the navigation entry rules are read
- THEN the link MUST be 40px high, padded 12px at its inline start, 15px, with a 12px gap and a 20px icon

#### Scenario: A caption follows the board
@e2e tests/e2e/spec-coverage/frankendesk-navigation-rows.spec.ts
- GIVEN `css/token-overrides/frankendesk.css`
- WHEN the caption rule is read
- THEN it MUST be 12px, weight 700, uppercase with 0.04em letter spacing, in `--frankendesk-workplace-subtle`

#### Scenario: Other sets keep their navigation
@e2e exclude a property of which files load, not of a page; covered by tests/vitest/frankendeskOtherSetsUnchanged.spec.js::is in the chain of no other set, so its override file loads only when it is applied and tests/vitest/frankendeskOtherSetsUnchanged.spec.js::is read by no stylesheet that every set loads (vitest)
- GIVEN any set other than `frankendesk`
- WHEN an app with a navigation loads
- THEN its entries MUST look as before

### Requirement: La Frankendesk draws the Europe open source illustration on its page ground
The `frankendesk` entry in `token-sets.json` MUST switch the `page_watermark` layout option on, and
`css/token-overrides/frankendesk.css` MUST name `img/illustrations/europe_opensource-tone.svg` as
`--thematiq-page-watermark-image` in the light scheme and `europe_opensource-tone-dark.svg` in both dark
scopes, with a box that shows the whole picture inside the window (`right bottom`, insets of 24px) and an
opacity under which the ink keeps 7:1 on the ground. The picture MUST be MijnBureau's own, kept as the
published PNG next to the vectors, and `img/illustrations/SOURCE.md`, `REUSE.toml`, the set's description
and the docs MUST credit it as "Illustration: MijnBureau (Ministerie van BZK), EUPL-1.2".

#### Scenario: The set switches the watermark on and names the picture
@e2e tests/e2e/spec-coverage/frankendesk-brand-and-ground.spec.ts
- GIVEN `token-sets.json` and `css/token-overrides/frankendesk.css`
- WHEN the `frankendesk` layout block and the override's custom properties are read
- THEN `page_watermark` MUST be `"1"` and the light and dark scopes MUST name the two tone variants

#### Scenario: Other sets draw no mark
@e2e exclude covered by tests/Unit/Service/LayoutOptionsServiceTest.php::testNoOtherSetLoadsThePageWatermark (phpunit)
- GIVEN any set other than `frankendesk` and `kvk`
- WHEN a signed-in page loads
- THEN `css/page-watermark.css` MUST NOT load and nothing MUST be drawn behind the content

#### Scenario: The credit travels with the picture
@e2e exclude covered by tests/Unit/IllustrationCreditTest.php (phpunit)
- GIVEN `img/illustrations/SOURCE.md` and `REUSE.toml`
- WHEN the illustration files are looked up
- THEN both MUST name MijnBureau (Ministerie van BZK) and EUPL-1.2 as their holder and licence

### Requirement: La Frankendesk draws the person chip of board DqCases
With the `frankendesk` set active, the initials chip in a board-look table that is not neutral MUST be 11px bold (700) in `--frankendesk-workplace-link` on `--frankendesk-workplace-soft`.

#### Scenario: The chip follows the board
@e2e exclude covered by tests/vitest/frankendeskWorkplace.spec.js::sets the initials 11px bold in blue on the soft blue (vitest)
- GIVEN `css/token-overrides/frankendesk.css`
- WHEN the chip rule is read
- THEN its initials MUST be 11px, weight 700, in the link blue on the soft blue

#### Scenario: Other sets keep the board look chip
@e2e tests/e2e/spec-coverage/frankendesk-other-sets-board-looks.spec.ts
- GIVEN any set other than `frankendesk`
- WHEN a list with people loads
- THEN the chip MUST look as before

### Requirement: La Frankendesk navigation insets follow the Sidebar board
With the `frankendesk` set active, the navigation's create button and rows MUST stand 14px in from the panel's
sides, the create button 20px from the panel's top, and a caption's words 10px further in than the rows. The
seam above the navigation's foot MUST hang on the first block after the main list, never under the create
button. The rules MUST be in `css/token-overrides/frankendesk.css`.

#### Scenario: The seam sits above the foot
- GIVEN `css/token-overrides/frankendesk.css`
- WHEN the seam rule is read
- THEN its selector MUST follow `.app-navigation__list` and MUST NOT follow `.app-navigation__body`

#### Scenario: Button, rows and captions are inset as the board
@e2e tests/e2e/spec-coverage/frankendesk-navigation-insets.spec.ts
- GIVEN `css/token-overrides/frankendesk.css`
- WHEN the inset rules are read
- THEN the create button wrapper MUST pad 20px 14px 14px, the lists 8px 14px with no gap, and a caption name 10px inline-start

#### Scenario: Other sets keep their navigation (la Frankendesk navigation insets follow the Sidebar board)
@e2e exclude a property of which files load, not of a page; covered by tests/vitest/frankendeskOtherSetsUnchanged.spec.js::is in the chain of no other set, so its override file loads only when it is applied and tests/vitest/frankendeskOtherSetsUnchanged.spec.js::is read by no stylesheet that every set loads (vitest)
- GIVEN any set other than `frankendesk`
- WHEN an app with a navigation loads
- THEN its button, rows, captions and foot MUST look as before

### Requirement: La Frankendesk navigation spacing follows the Sidebar board
With the `frankendesk` set active, navigation rows MUST be 2px apart and a group caption MUST sit 22px under
the group above it, except a caption that opens the list. The seam above the navigation's foot MUST be the
tricolore band (`--frankendesk-workplace-band`, `--frankendesk-workplace-band-height` high), 12px clear above and
under it and 10px in from the rows' sides. The rules MUST be in `css/token-overrides/frankendesk.css`.

#### Scenario: Rows and captions are spaced as the board
- GIVEN `css/token-overrides/frankendesk.css`
- WHEN the navigation spacing rules are read
- THEN a row after a row MUST have a 2px top margin and a caption a 22px top margin

#### Scenario: The foot seam is inset as the board
- GIVEN `css/token-overrides/frankendesk.css`
- WHEN the seam rule is read
- THEN it MUST have margin 12px 10px, be `--frankendesk-workplace-band-height` high and draw `--frankendesk-workplace-band`

#### Scenario: Other sets keep their navigation (la Frankendesk navigation spacing follows the Sidebar board)
@e2e exclude a property of which files load, not of a page; covered by tests/vitest/frankendeskOtherSetsUnchanged.spec.js::is in the chain of no other set, so its override file loads only when it is applied and tests/vitest/frankendeskOtherSetsUnchanged.spec.js::is read by no stylesheet that every set loads (vitest)
- GIVEN any set other than `frankendesk`
- WHEN an app with a navigation loads
- THEN its rows, captions and foot MUST look as before

### Requirement: La Frankendesk sets every La Suite text in Public Sans
With the `frankendesk` set active, `--lasuite-font-family`, which the La Suite body, heading and
form rules read directly, MUST start with `'Public Sans'` (the set's stack, see "Public Sans, square corners") and MUST NOT name Marianne. It MUST be declared
in `css/token-overrides/frankendesk.css`, so no other set's font stack changes.

#### Scenario: The La Suite font variable is Public Sans first
- GIVEN `css/token-overrides/frankendesk.css`
- WHEN its `:root` block is read
- THEN `--lasuite-font-family` MUST start with `'Public Sans'`
- AND it MUST NOT contain `Marianne`

@e2e exclude covered by tests/vitest/frankendeskWorkplace.spec.js::sets the La Suite font variable in Public Sans and never names Marianne (vitest, reads the :root block of css/token-overrides/frankendesk.css)

#### Scenario: Other sets keep their stack
- GIVEN any set other than `frankendesk`
- WHEN its pages load
- THEN `--lasuite-font-family` MUST resolve to the value in `css/systems/lasuite/fonts.css`

@e2e exclude covered by tests/Unit/LasuiteFontStackTest.php::testOnlyFrankendeskRestatesTheLasuiteFontFamily (phpunit: only lasuite's fonts.css, which names Marianne, Inter, sans-serif, and frankendesk's own two files declare the variable) and ::testNoSetExtendsFrankendesk

### Requirement: La Frankendesk draws the greeting band of board LpToday
With the `frankendesk` set active, a launchpad title widget with figures MUST sit on a band in
`--frankendesk-workplace-card` across the window under a 1px `--frankendesk-workplace-line`; its greeting
MUST be 32px semibold, and its figure tiles MUST have 4px corners, a 26px value in
`--frankendesk-workplace-link` and a `--frankendesk-workplace-ground` background. The rules MUST be in
`css/token-overrides/frankendesk.css`.

#### Scenario: The band and tiles follow the board
- GIVEN `css/token-overrides/frankendesk.css`
- WHEN the title widget rules are read
- THEN the band MUST be the card white under a 1px line, the greeting size 32px, the tile corners 4px

#### Scenario: Other sets keep their title widget
@e2e exclude covered by tests/vitest/setScopedBoardRules.spec.js::no shared stylesheet reads a --%s- token, so every other set keeps its look (vitest) and tests/Unit/Service/CssInjectionServiceTest.php::testASetWithoutElementOverridesLoadsNothingExtra (phpunit)
- GIVEN any set other than `frankendesk`
- WHEN a dashboard with a title widget loads
- THEN it MUST look as before

### Requirement: La Frankendesk lays out launchpad in the column of board LpToday
With the `frankendesk` set active, `#launchpad-app .launchpad-container` MUST be at most 1280px wide with 24px
inline padding and 8px GridStack item margins; the widget wrapper inside a title widget with figures MUST draw no
border, corners or background; a labelled tile MUST be `--frankendesk-workplace-card` under a 1px
`--frankendesk-workplace-line` with 4px corners. The rules MUST be in `css/token-overrides/frankendesk.css`.

#### Scenario: Column, band and tiles follow the board
@e2e exclude covered by tests/vitest/frankendeskWorkplace.spec.js::centres launchpad in a 1280px column, 24px plus the 8px item margin from its sides and tests/vitest/frankendeskWorkplace.spec.js::draws the greeting band without a card inside it and tests/vitest/frankendeskWorkplace.spec.js::draws the app tiles white under a 1px line, square (vitest)
- GIVEN `css/token-overrides/frankendesk.css`
- WHEN the launchpad rules are read
- THEN the column MUST be 1280px with 24px padding, the band wrapper borderless and the tile white with a 1px line

#### Scenario: Other sets keep their launchpad layout
@e2e exclude covered by tests/vitest/setScopedBoardRules.spec.js::no shared stylesheet reads a --%s- token, so every other set keeps its look (vitest) and tests/Unit/Service/CssInjectionServiceTest.php::testASetWithoutElementOverridesLoadsNothingExtra (phpunit)
- GIVEN any set other than `frankendesk`
- WHEN a launchpad dashboard loads
- THEN it MUST look as before

### Requirement: La Frankendesk widget cards follow the board geometry
With the `frankendesk` set active, a widget card's header MUST be padded 18px 20px 8px, its title MUST
be `--frankendesk-card-title-size` (17px), and a list card's body MUST be inset 20px by margin under a
1px rule in `--frankendesk-workplace-hover`. The rules MUST be in `css/token-overrides/frankendesk.css`.

#### Scenario: The header and title follow the board
@e2e exclude covered by tests/vitest/frankendeskWorkplace.spec.js::pads the header 18px on top, 20px inline, 8px under and tests/vitest/frankendeskWorkplace.spec.js::sets the title at the card title size (vitest)
- GIVEN `css/token-overrides/frankendesk.css`
- WHEN the widget header and title rules are read
- THEN the header padding MUST be `18px 20px 8px` and the title size MUST read `--frankendesk-card-title-size`

#### Scenario: A list body is ruled under the title
@e2e exclude covered by tests/vitest/frankendeskWorkplace.spec.js::insets a list body 20px by margin under a hover-grey rule (vitest)
- GIVEN `css/token-overrides/frankendesk.css`
- WHEN the widget body rule is read
- THEN it MUST set `margin-inline: 20px`, `padding-inline: 0` and a 1px top rule in the hover grey

#### Scenario: Other sets keep their widget cards
@e2e tests/e2e/spec-coverage/frankendesk-other-sets-board-looks.spec.ts
- GIVEN any set other than `frankendesk`
- WHEN a dashboard loads
- THEN its widget cards MUST look as before

### Requirement: La Frankendesk's top bar has board Header's sizes
With the `frankendesk` set active, the top bar MUST draw the emblem 41 by 36px, 24px from the window's edge, the app's
name 17px bold in the ink, and the pinned apps 40px high, the open one bold in the link colour over a 2px line in the
link colour without a fill.

#### Scenario: The brand and the pins
@e2e exclude covered by tests/vitest/frankendeskBoardRoles.spec.js (the emblem) and tests/vitest/frankendeskWorkplace.spec.js::sets the app name 17px bold in the ink and the organisation 12px subtle, ::draws the pinned apps 40px, the open one bold over a 2px blue line and ::starts the bar 24px in, over the La Suite sheet's important 18px (vitest)
- GIVEN `css/token-overrides/frankendesk.css`
- WHEN the brand, brand bar and pin rules are read
- THEN the emblem MUST be `41px` by `36px`, the bar's `padding-inline-start` `24px`, the name `font-weight: 700` in
  `var(--frankendesk-workplace-ink)`, a pin `height: 40px` and the open pin `background: transparent`,
  `box-shadow: inset 0 -2px 0 var(--frankendesk-workplace-link)` and `font-weight: 700`

### Requirement: Every app that is not open sits on the soft blue in La Frankendesk's apps menu
With the `frankendesk` set active, the icon ground of every app tile that is not the open app, an organisation app
included, MUST be `--frankendesk-workplace-soft` (`#e3e3fd`).

#### Scenario: An organisation app
@e2e exclude covered by tests/vitest/frankendeskWorkplace.spec.js::puts a 26px blue glyph on a 44px soft blue ground, white on the open app (vitest)
- GIVEN `css/token-overrides/frankendesk.css`
- WHEN the rule for `a.app-item[data-thematiq-work]:not(.app-item--active) .app-item__circle` is read
- THEN its background MUST be `var(--frankendesk-workplace-soft)`

### Requirement: The list page's state tabs and segment switch follow board DqCases v2
The frankendesk set SHALL leave a quick-filter strip drawn as tabs to the library's tab styling and SHALL
colour it and the segment switch from its workplace tokens.

#### Scenario: Quick filters drawn as tabs
@e2e exclude covered by tests/vitest/frankendeskIndexControls.spec.js::draws quick filters as tabs on the hairline, the current one in #000091 over a 2px indicator, its count in a pill (vitest)
- GIVEN an index page in the board look with `quickFilterStyle: "tabs"` under the frankendesk set
- WHEN the page renders
- THEN the tabs draw underlined on the hairline with their counts in pills, the current tab in #000091 with a 2px indicator

#### Scenario: Quick filters drawn as chips
@e2e exclude covered by tests/Unit/FrankendeskStartPageScenarioSheetTest.php::testQuickFiltersDrawnAsChipsAreJoined36pxButtons (phpunit), which reads the joined 36px square buttons' rule
- GIVEN an index page in the board look with chip quick filters under the frankendesk set
- THEN they draw as joined 36px buttons as before

#### Scenario: Segment switch
@e2e exclude covered by tests/vitest/frankendeskIndexControls.spec.js::draws the segment switch square with a 1px edge in the text colour at 14px, the pressed one filled #000091 with white words and tests/vitest/frankendeskWorkplace.spec.js::fills the pressed segment blue with white words, square (board DqCases v2 .f-seg) (vitest)
- GIVEN an index page with `segmentFilters` under the frankendesk set
- THEN the buttons are square with a 1px edge in the text colour, 14px, and the pressed one is filled #000091 with white words

### Requirement: Record header buttons follow board DqCase
Under the frankendesk set, the buttons with words in a record page's header SHALL be square, 40px high,
15px medium, without an icon, the primary filled #000091 and a secondary white with a #000091 edge and words.

#### Scenario: Case page header
@e2e exclude covered by tests/vitest/frankendeskWorkplace.spec.js::draws the record header buttons square, 15px, blue, without icons (board DqCase) (vitest)
- GIVEN a case page in the board look under the frankendesk set
- WHEN it renders "Aanvulling vragen" (secondary) and "Intake afronden" (primary)
- THEN both are square 40px buttons with 15px words and no icon, outlined and filled in #000091

#### Scenario: List stepper
@e2e exclude covered in part by tests/vitest/frankendeskWorkplace.spec.js::leaves the list stepper's icon-only buttons out of the record header rules (vitest on the override file: every record header button rule excludes the list navigation and icon-only buttons; that the stepper then paints its own look needs the record page in a browser)
- GIVEN the previous and next record buttons (icon only)
- THEN they keep their own look

### Requirement: La Frankendesk's header rules outrank the shared header sheets
With the `frankendesk` set active, the bar's start padding MUST be `24px !important` (the La Suite element sheet pads
it `18px !important`), and the pinned-app rules MUST carry `#header:not(#x)` so they outrank
`css/header-hairline.css`, which loads later with the same selectors.

#### Scenario: The bar's start and the pins
@e2e exclude covered by tests/Unit/FrankendeskHeaderSheetTest.php::testTheBarStartsTwentyFourPixelsInOnWideScreens and tests/Unit/FrankendeskHeaderSheetTest.php::testEveryPinRuleOutranksTheHairlineSheet (phpunit)
- GIVEN `css/token-overrides/frankendesk.css`
- WHEN the bar's media rule and the pin rules are read
- THEN `padding-inline-start` MUST be `24px` and important, and the pin rules MUST end in
  `#header:not(#x) .thematiq-app-pins__pin[data-thematiq-pin]`

### Requirement: La Frankendesk's user chip and apps menu titles follow boards Header and AppMenu
With the `frankendesk` set active, the user's name MUST be in `--frankendesk-workplace-ink`, the avatar's initials
700, the apps menu's "Apps" title and section headings 700, and an external entry's name in the ink.

#### Scenario: The chip and the titles
@e2e tests/e2e/spec-coverage/frankendesk-apps-menu-cards.spec.ts
- GIVEN `css/token-overrides/frankendesk.css`
- WHEN the user chip, title and external label rules are read
- THEN they MUST carry those values

### Requirement: La Frankendesk's case list follows board DqCases
With the `frankendesk` set active, the board look's `--cn-board-card-radius` MUST be `0`, a board-look list's
`.cn-index-page__main--table` and `.cn-table-container` MUST have square corners, the title column's cell
(`td.cn-table-col--title`) and any link in it MUST be in `--frankendesk-workplace-ink` without an underline, the board
toolbar's search input MUST have the `--frankendesk-workplace-field` fill, no box and a `2px` underline in
`--frankendesk-workplace-field-edge`, and a list person chip's initials MUST be 700 on `--frankendesk-workplace-soft`.

#### Scenario: The card, the title, the search and the chip
@e2e exclude covered by tests/vitest/frankendeskWorkplace.spec.js::squares the list card and tests/vitest/frankendeskWorkplace.spec.js::writes the row title in the ink without an underline and tests/vitest/frankendeskWorkplace.spec.js::draws the search as the grey field with a 2px underline and tests/vitest/frankendeskWorkplace.spec.js::sets the initials 11px bold in blue on the soft blue (vitest)
- GIVEN `css/token-overrides/frankendesk.css`
- WHEN the list rules are read
- THEN `--cn-board-card-radius` MUST be `0` and the index card's `border-radius` `0`, the title cell's `color` the ink
  and `text-decoration` `none`, the search input's `background-color` the field grey with a `2px` underline, and the
  initials `700` on the soft blue

### Requirement: The frankendesk start-page bar list is the board's .f-bar list
The frankendesk set MUST draw a bar list inside a launchpad widget as rows on an 8px pad, each under a 1px rule, with
a 180px label column, a square 10px track and a 56px value column at weight 500, without a norm mark.

#### Scenario: The team lead's workload card
@e2e exclude stylesheet rules, no page of their own; covered by tests/vitest/frankendeskWorkplace.spec.js::the La Frankendesk start-page bar list draws the board LpTeamLead .f-bar rows and ::the La Frankendesk start-page bar list body starts on the head's 8px and runs 20px in from the card sides (vitest)
- GIVEN the frankendesk set and the "Werkvoorraad per adviseur" bar-list chart
- WHEN the card renders
- THEN the first row's rule is the line under the head and the rows are 8px 0 apart under 1px rules

### Requirement: La Frankendesk's board-look rules reach the app root's board look
With the `frankendesk` set active, a rule meant for a board-look page MUST match when `.cn-look-board` sits on an
ancestor of `#app-content-vue` (nextcloud-vue's CnAppRoot) as well as when it sits inside it (CnDetailPage). No
selector in the set MAY reach a board look only through `#app-content-vue .cn-look-board`.

#### Scenario: A list page under a board-look app
@e2e exclude covered by tests/vitest/frankendeskWorkplace.spec.js::reaches the index page under the app root's board look (CnAppRoot puts .cn-look-board on #content-vue, above #app-content-vue) (vitest)
- GIVEN `css/token-overrides/frankendesk.css`
- WHEN every rule's selector is read with `:is(.cn-look-board #app-content-vue, #app-content-vue .cn-look-board)` removed
- THEN no selector MUST still contain `#app-content-vue .cn-look-board`

### Requirement: La Frankendesk's list page head follows board DqCases
With the `frankendesk` set active, a content area (`#app-content-vue`) holding an index page MUST have no margin, no
radius and no fill, the navigation toggle MUST be hidden from 1024px, a board-look index page MUST be padded
`24px 32px 48px`, its header trail MUST take the first grid row at 13px in `--frankendesk-workplace-subtle` without
the current crumb, the title the second row on a `36px` line, and the header buttons rows 1 to 3 aligned to the end.

#### Scenario: The list head
@e2e exclude covered by tests/vitest/frankendeskWorkplace.spec.js::lays the list on the grey ground with no floating card, title at x 296 and tests/vitest/frankendeskWorkplace.spec.js::puts the trail above the title, the title on a 36px line, the buttons at the foot (vitest)
- GIVEN `css/token-overrides/frankendesk.css`
- WHEN the list page rules are read
- THEN the content area's `margin` MUST be `0` and its `background` `transparent`, the index page's `padding`
  `24px 32px 48px`, the trail's `grid-row` `1` and `font-size` `13px`, the title's `grid-row` `2` and `line-height`
  `36px`, and the buttons' `grid-row` `1 / span 3` with `align-self: end`

### Requirement: La Frankendesk's case list table head follows board DqCases
With the `frankendesk` set active, on a board-look page the selection column of a board table MUST be `44px` wide with
`padding-inline: 14px 0`, and a column head's sort chevron (`.cn-table-header__chevron`) MUST NOT be displayed.

#### Scenario: The table head of My cases
@e2e exclude covered by tests/vitest/frankendeskWorkplace.spec.js::draws the selection column 44px with the checkbox 14px in and tests/vitest/frankendeskWorkplace.spec.js::draws the column heads without a sort chevron (vitest)
- GIVEN `css/token-overrides/frankendesk.css`
- WHEN the table rules are read
- THEN the selection column's `width` and `min-width` MUST be `44px` and its `padding-inline` `14px 0`
- AND `.cn-data-table .cn-table-header__chevron` MUST have `display: none`

### Requirement: La Frankendesk's case list trail, tabs row and filter selects follow board DqCases
With the `frankendesk` set active, on a board-look index page the header trail's crumbs MUST have no height, padding,
edge or underline of their own; a tabs-style quick-filter row's tablist MUST take the row (`flex: 1 1 auto`); with such a
row the row's bottom margin and the toolbar search row's top margin MUST be `0`; a filter select's input MUST be sized to
its content; and a tertiary header button in an NcActions trigger MUST be `16px` in at both sides.

#### Scenario: The head and toolbar of My cases
@e2e exclude covered by tests/vitest/frankendeskWorkplace.spec.js::draws the trail as one flat line of words and tests/vitest/frankendeskWorkplace.spec.js::flattens the trail crumb with important declarations, so the library button cannot win and tests/vitest/frankendeskWorkplace.spec.js::lets the state tabs take their row and the toolbar sit 20px under it and tests/vitest/frankendeskWorkplace.spec.js::sizes a filter select to its words (vitest)
- GIVEN `css/token-overrides/frankendesk.css`
- WHEN the case list rules are read
- THEN the trail crumb rule MUST set `min-height: 0`, `padding: 0` and `text-decoration: none` (each `!important`)
- AND `.cn-quick-filter-bar--tabs .cn-quick-filter-bar__tabs` MUST have `flex: 1 1 auto`
- AND `.cn-index-page__filter-select-input` MUST have `field-sizing: content`

### Requirement: The frankendesk greeting figures follow the board's .f-h value
The frankendesk set MUST draw a launchpad title widget figure's value on a 1.25 line, and a warning-tone figure's value
in the set's warning colour.

#### Scenario: The team lead's deadline figure
@e2e exclude covered by tests/Unit/FrankendeskGreetingFigureSheetTest.php::testTheFigureValueIsTwentySixPixelsOnAOneTwentyFiveLine and tests/Unit/FrankendeskGreetingFigureSheetTest.php::testAWarningToneTileTakesTheSetsWarningColourAsItsAccent (phpunit), which read the sheet: the value is 26px on a 1.25 line (32.5px) and a warning-tone tile takes the set's warning colour #b34000
- GIVEN the frankendesk set and the My team greeting band with a warning figure
- WHEN the band renders
- THEN the value is 26px on a 32.5px line in #b34000

### Requirement: The frankendesk greeting band's title is the board's .f-h
The frankendesk set MUST draw the title of a launchpad title widget with figures at font-weight 700, line-height 1.25
and letter-spacing 0.

#### Scenario: Board LpToday's greeting
@e2e exclude covered by tests/vitest/frankendeskWorkplace.spec.js::draws the title as the board .f-h: bold, a 1.25 line, no tracking and tests/vitest/frankendeskWorkplace.spec.js::sets the greeting 32px and the figure tiles as the board (vitest)
- GIVEN the frankendesk set and Launchpad's start page with the greeting band
- WHEN the page renders
- THEN "Goedemorgen, <name>" MUST draw 32px, weight 700, a 1.25 line (40px at 32px) and no tracking

### Requirement: La Frankendesk's header search follows board Header
With the `frankendesk` set active, the header search field MUST have the `--frankendesk-workplace-field` fill, no
border but a 2px underline in `--frankendesk-workplace-field-edge`, square corners and a 40px height, with a selector
that outranks `css/header-hairline.css`'s field rule, and the search menu MUST be at most 394px wide.

#### Scenario: The search field
@e2e exclude covered by tests/Unit/FrankendeskHeaderSheetTest.php::testTheSearchFieldIsTheBoardField and tests/Unit/FrankendeskHeaderSheetTest.php::testTheSearchMenuIsAtMostBoardWidth (phpunit)
- GIVEN `css/token-overrides/frankendesk.css`
- WHEN the header search rules are read
- THEN the field rule's selector MUST contain `#header:not(#x)` and set `background-color`
  `var(--frankendesk-workplace-field) !important` and `border-bottom`
  `2px solid var(--frankendesk-workplace-field-edge) !important`, and the search menu's `max-width` MUST be `394px`

### Requirement: La Frankendesk's list page text buttons follow board DqCases
With the `frankendesk` set active, a tertiary header button of a board-look index page MUST be `40px` high, padded
`0 16px`, without border and radius, on `--frankendesk-ground`, with words and icon in `--frankendesk-workplace-link`
at `15px` weight `500`.

#### Scenario: Kolommen and Exporteren on My cases
@e2e exclude covered by tests/vitest/frankendeskWorkplace.spec.js::draws the text buttons beside the title 40px, square, edgeless on the ground, in blue 15px words (vitest)
- GIVEN `css/token-overrides/frankendesk.css`
- WHEN the rule for `.cn-index-page__header-buttons .button-vue--tertiary` is read
- THEN its `height` MUST be `40px`, `padding` `0 16px`, `border` `0`, `border-radius` `0`, `background`
  `var(--frankendesk-ground)`, `color` `var(--frankendesk-workplace-link)` and `font-size` `15px`

### Requirement: The frankendesk state tab's label draws on an 18px line
The frankendesk set MUST give the label span of a board-look state tab a line-height of 18px.

#### Scenario: DqCases state tabs
@e2e exclude covered by tests/vitest/frankendeskWorkplace.spec.js::draws them 42px high with the words (the label span too) on an 18px line, as board DqCases (vitest)
- GIVEN the frankendesk set and the case list's state tabs
- WHEN the tabs render
- THEN each tab label's line box is 18px tall

### Requirement: The frankendesk state tabs are the board's .f-tab
The frankendesk set MUST draw a board-look list page's quick-filter tabs 42px high with their words on an 18px line.

#### Scenario: Board DqCases' tabs
@e2e exclude stylesheet rule, no page of its own; covered by tests/vitest/frankendeskWorkplace.spec.js::the La Frankendesk state tabs draws them 42px high with the words (the label span too) on an 18px line, as board DqCases (vitest)
- GIVEN the frankendesk set and My cases with its state tabs
- WHEN the page renders
- THEN each tab MUST be 42px high and its label line 18px

### Requirement: The frankendesk record-list status pill is the board's small pill
The frankendesk set MUST draw a status badge inside a `.cn-status-list` at 12px, weight 500, padding 2px 10px, radius
9px and a normal line height, with the purple tone in the set's soft blue and link blue.

#### Scenario: A case in progress on the start page
@e2e exclude covered by tests/Unit/FrankendeskStartPageScenarioSheetTest.php::testACaseInProgressIsASmallPillInTheSetsSoftBlueAndLinkBlue (phpunit), which reads the pill's 12px 500 text on a 2px 10px pad and the set's #000091 on #e3e3fd
- GIVEN the frankendesk set and launchpad's "Mijn zaken" card listing a case with a purple status
- WHEN the card renders
- THEN the pill is 18px tall, 12px 500 text in #000091 on #e3e3fd

### Requirement: The frankendesk start-page news cards are the board's rows
The frankendesk set MUST draw an announcement card inside a launchpad widget without its edge and accent, under a 1px
rule on an 11px vertical pad, with a 15px 500 title, a 14px text on a 1.5 line and a 13px muted meta.

#### Scenario: News on the Today page
@e2e exclude covered by tests/vitest/frankendeskWorkplace.spec.js::draws one-column announcement cards as the board rows (vitest)
- GIVEN the frankendesk set and a one-column announcements card without a picture band
- WHEN the card renders
- THEN each message is a row under a 1px rule with no card border

### Requirement: The frankendesk start-page table card runs its table from border to border
The frankendesk set MUST draw a launchpad card whose body holds an object table with a visible head without body
padding, with 12px between the card head and the table.

#### Scenario: Deadlines at risk on the team lead page
<!-- @e2e exclude covered in part by tests/vitest/frankendeskTableCardAndFoldout.spec.js::lets a table card with a head run from border to border, with no padding round its content (vitest); the card content with no padding and the head's 12px under it; the 14px first column inset is measured in a browser, so that clause has no test -->
- GIVEN the frankendesk set and a launchpad object-list card that renders a table with a head
- WHEN the card renders
- THEN the table's head starts at the card's border and its first column text 14px in

### Requirement: The frankendesk set draws a bordered next action in its host's colour
The frankendesk set MUST draw the words of a table's bordered next-action button in `--cn-next-action-color`, falling
back to the set's link blue, the same colour as its edge.

#### Scenario: Voorrang geven
@e2e exclude stylesheet rule, no page of its own; covered by tests/vitest/frankendeskWorkplace.spec.js::the La Frankendesk bordered next action points La Suite's tertiary content token at the next-action colour (vitest)
- GIVEN the frankendesk set and the Launchpad team lead Termijnen table with `--cn-next-action-color` set
- WHEN a bordered next-action button renders
- THEN its label is drawn in that colour, not La Suite's violet

### Requirement: The frankendesk start page puts the first row on the head's 8px
The frankendesk set MUST place the first row of a start page news list and bar list 8px under the card head on a
single 1px rule, and MUST draw a warning greeting figure in the set's warning colour.

#### Scenario: The team lead's news card
@e2e exclude covered by tests/Unit/FrankendeskStartPageScenarioSheetTest.php::testTheNewsCardDrawsOneRulePerRowOn11pxPad (phpunit), which reads the row rule and the 11px pad
- GIVEN the frankendesk set and a start page with a one-column news card
- WHEN the page renders
- THEN one rule runs under the head and the first news row starts 11px below it

#### Scenario: A warning figure on the greeting band
@e2e exclude covered by tests/Unit/FrankendeskGreetingFigureSheetTest.php::testAWarningFigureOnTheGreetingBandReadsTheSetsWarningColour and tests/Unit/FrankendeskGreetingFigureSheetTest.php::testTheSetsWarningColourIsTheBoardsOrange (phpunit), which read the sheet and the set's token file: the band's figure takes --color-element-warning from the set's warning colour, which is #b34000
- GIVEN a greeting figure whose caption asks for the warning colour
- WHEN the page renders
- THEN it is drawn in #b34000

### Requirement: The frankendesk start page column is 32px in from its 1280px edge
The frankendesk set MUST pad the Launchpad container 24px on each side from 641px up, so with the 8px item margin the
cards start 32px into the 1280px column, as boards LpToday and LpTeamLead draw them.

#### Scenario: A 1440px window
@e2e exclude covered by tests/Unit/FrankendeskStartPageScenarioSheetTest.php::testA1440pxWindowPadsTheColumn24pxFromTheWindowsWidth641Up (phpunit), which reads the sheet's 24px column padding from 641px up and checks the board's x 112 and 1216px row against the 1440px window
- GIVEN the frankendesk set and a Launchpad start page in a 1440px window
- WHEN the grid renders
- THEN the first card starts at x 112 and the row is 1216px wide

### Requirement: The frankendesk set draws every surface square
The frankendesk set MUST draw cards, panels, containers and tab panels with radius 0, and MUST leave the control
radius of buttons and fields and the radius of dialogs as they are.

#### Scenario: The case page's next step card
@e2e exclude covered by tests/Unit/FrankendeskStartPageScenarioSheetTest.php::testTheNextStepCardIsSquareAndItsButtonKeepsTheControlRadius (phpunit), which reads the card's radius 0 and finds no rule that reshapes its button
- GIVEN the frankendesk set and a Dossiq case page with a "Wat nu?" card
- WHEN the page renders
- THEN the card and its left accent have square corners
- AND the "Volgende stap" button keeps the set's control radius

### Requirement: The frankendesk case page's secondary header button has blue words
The frankendesk set MUST draw the words of a board-look detail header's secondary button in the set's link blue,
the same colour as its edge.

#### Scenario: Aanvulling vragen
@e2e exclude covered in part by tests/vitest/frankendeskWorkplace.spec.js::draws the secondary header button's words in the link blue, the colour of its edge (vitest on the override file: the words and the edge both read the link blue, which is #000091 in the light scope; the rendered label on a Dossiq case page needs a browser)
- GIVEN the frankendesk set and a Dossiq case page in the board look
- WHEN a secondary header button renders
- THEN its label is drawn in #000091, as its border

### Requirement: The frankendesk case page titles its side cards as cards
The frankendesk set MUST draw the board-look detail page's side column 360px wide and MUST draw its card titles in
the set's ink colour.

#### Scenario: The Termijn card on a case
@e2e exclude covered in part by tests/vitest/frankendeskWorkplace.spec.js::draws the side column 360px wide and ::draws the side card titles in the ink, and the ink is #161616 in the light scope (vitest on the override file: the rule's values are asserted, not their `!important` flags, and not the rendered page)
- GIVEN the frankendesk set and a Dossiq case page with a side column
- WHEN the page renders
- THEN the side column is 360px wide
- AND the "Termijn" title is drawn in #161616

### Requirement: The frankendesk case page draws its stage strip as the board
The frankendesk set MUST draw the board-look stages bars 6px high and square, a done step green, the current step in
the link blue and an open step in the line grey, with no gap between steps and 12px right padding per step, and the
step name in 14px weight 500, in the ink for done and current steps and the muted grey for open ones.

#### Scenario: A case at its second step
@e2e exclude covered in part by tests/vitest/frankendeskWorkplace.spec.js::draws the stage bars 6px, square and gapless: done green, current the link blue, open the line grey and ::draws step names 14px 500, in the ink for done and current steps and the muted grey for open ones (vitest on the override file: the bar tokens and the label rules are asserted, not the rendered strip at step 2)
- GIVEN the frankendesk set and a Dossiq case page in the board look at step 2
- WHEN the stage strip renders
- THEN step 1's bar is green, step 2's blue and the later steps grey, all square
- AND the names of steps 1 and 2 are #161616 weight 500, the later ones #666666

### Requirement: The frankendesk case page draws the case name in the ink
The frankendesk set MUST draw the board-look detail page's title in the set's ink colour on a 36px line, and the line
under it in weight 400.

#### Scenario: The name of a case
@e2e exclude covered by tests/vitest/frankendeskWorkplace.spec.js::draws the name in the ink on a 36px line and the line under it regular (vitest)
- GIVEN the frankendesk set and a Dossiq case page
- WHEN the page renders
- THEN the case name is drawn in #161616 with a 36px line height
- AND the header line under it is drawn in weight 400

### Requirement: The frankendesk case page draws the case type as a grey chip
The frankendesk set MUST draw the board-look detail header's type pill in the set's chip grey (#e5e5e5) with the chip
text (#3a3a3a), 12px weight 500, 22px high.

#### Scenario: The case type above a case
@e2e exclude covered by tests/vitest/frankendeskWorkplace.spec.js::draws the type pill as the grey chip, 12px 500 on 22px (vitest)
- GIVEN the frankendesk set and a Dossiq case page in the board look
- WHEN the header renders the case type pill
- THEN it is a 22px grey chip with 12px weight 500 text in #3a3a3a

### Requirement: The frankendesk next-step card is square
The frankendesk set MUST draw the next-step ("Wat nu?") card with radius 0 in every look, so its accent edge stays
straight.

#### Scenario: The next step on a case page
@e2e exclude covered by tests/vitest/frankendeskWorkplace.spec.js::draws the card square, so its accent edge does not bend round a corner (vitest)
- GIVEN the frankendesk set and a Dossiq case page in the board look
- WHEN the "Wat nu?" card renders
- THEN its corners are square
- AND its inset accent edge runs straight from top to bottom

### Requirement: The set draws navigation entries and captions as board Sidebar
The `frankendesk` override layer MUST place a navigation entry's words 44px in (12px inset, 20px
icon, 12px gap), MUST draw the current entry in 700 with a 2px rail in the link colour at its start
and MUST draw group captions in 700. Other sets MUST NOT change.

#### Scenario: The current entry
@e2e exclude covered by tests/vitest/frankendeskWorkplace.spec.js::draws the current entry bold with a 2px rail in the link colour and tests/vitest/frankendeskWorkplace.spec.js::draws an entry 40px, 12px in, 15px regular, icon 12px from the label (vitest)
- GIVEN the frankendesk demo with the frankendesk set
- WHEN Dossiq renders with "Mijn zaken" current
- THEN its words MUST be 700, 44px from the entry's start
- AND a 2px rail in the link colour MUST run along its start

#### Scenario: A group caption
@e2e exclude covered by tests/vitest/frankendeskWorkplace.spec.js::sets a caption 12px bold in the subtle grey and tests/vitest/frankendeskWorkplace.spec.js::sets a caption in capitals (vitest)
- GIVEN a navigation caption such as "Relaties"
- THEN it MUST be 12px uppercase in 700

### Requirement: The set draws navigation counts and the settings foldout as board Sidebar
The `frankendesk` override layer MUST draw a navigation count of the board look
(`.cn-app-nav__count`, not an attention count) on the chip grey in 500, and MUST draw the
settings foldout button (`[data-testid='cn-nav-settings']`) as a navigation entry: 14px in from
the panel's sides, 40px, a 20px filled cog 12px in, words 44px in, 15px regular in the text
colour. Other sets MUST NOT change.

#### Scenario: A count
@e2e exclude covered by tests/vitest/frankendeskWorkplace.spec.js::draws a navigation counter as a 22px pill, 12px medium on the chip grey (vitest)
- GIVEN the frankendesk demo with the frankendesk set
- WHEN "Mijn zaken" shows a count
- THEN the count MUST be 22px high on #e5e5e5, 12px in 500

#### Scenario: The settings foldout
<!-- @e2e exclude covered in part by tests/vitest/frankendeskTableCardAndFoldout.spec.js::draws the settings foldout as an entry 14px in from each side, its words 15px regular in the text colour (vitest); the 14px margin and the 15px 400 words in the text colour; the 44px word inset and the 20px cog are not read here, so those clauses have no test -->
- GIVEN the navigation foot shows "Instellingen"
- THEN its words MUST be 15px 400 in the text colour, 44px from the row's start
- AND its icon MUST be the 20px filled cog in the text colour
- AND the foldout container itself MUST start 14px from the panel's start and end 14px before its
  end (a margin, so the container is the entry), its words 44px from the container's start

### Requirement: The top bar ends as board Header draws it
With the frankendesk set active at 513px or wider, the top bar MUST end 20px after the user chip, with no end margin
on `.header-end`, the divider before the person 10px after the control before it and 6px before the person, and
the chip's chevron in the subtle grey.

#### Scenario: The search field reaches its board width
@e2e tests/e2e/spec-coverage/frankendesk-top-bar.spec.ts
- GIVEN the frankendesk set at 1440px, five named pins, the bell and the user chip of board Header
- WHEN the top bar is drawn
- THEN the user chip ends 20px from the window's right edge
- AND the search field is 394px wide, within compdiff's size tolerance

#### Scenario: Other sets keep their bar (top bar ends as board Header draws it)
@e2e exclude covered by tests/Unit/Service/CssInjectionServiceTest.php::testASetWithoutElementOverridesLoadsNothingExtra (phpunit): the rules live only in css/token-overrides/frankendesk.css, which never loads for another set
- GIVEN the zuiddrecht or kvk set
- WHEN the top bar is drawn
- THEN none of these rules apply, because they live only in css/token-overrides/frankendesk.css

## Known gaps

These are recorded, not required, and belong to other capabilities or need a decision:

- The parent's `--nldesign-color-text-muted` `#75758a` measures 4.499:1 on white (inherited from
  `lasuite`). This set keeps it for parity and uses `#666666` for card body copy.
- The parent's status colours no longer match the ramp's status steps (see the first requirement).
- No public portal links the dark variant yet (portaliq `templates/site.php` explains why), so the
  dark values of the portal layer are reached only by a consumer that reads the tokens directly.
