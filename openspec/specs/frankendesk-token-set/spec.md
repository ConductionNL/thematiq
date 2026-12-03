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
@e2e exclude Static file check: tests/vitest/frankendeskTokenSet.spec.js reads the files
- GIVEN `css/tokens/lasuite.css` and `css/tokens/frankendesk.css`
- WHEN every custom property of the parent is looked up in the set
- THEN each one MUST be declared there
- AND each one that is not a colour, font family or radius MUST have the parent's value

#### Scenario: The set wears the tricolore
@e2e exclude Static file check: tests/vitest/frankendeskTokenSet.spec.js reads the files
- GIVEN `frankendesk` is the active token set
- WHEN the bundle bridge's colour mappings are resolved with the set loaded after it
- THEN `--lasuite-color-brand-650` and `-550` MUST resolve to `#000091`
- AND each bridge colour the set declares MUST resolve to the set's value, except the dark border

#### Scenario: Public Sans, square corners
@e2e exclude Static file check: tests/vitest/frankendeskTokenSet.spec.js reads the files
- GIVEN `frankendesk` is the active token set
- WHEN `--nldesign-font-family`, `--nldesign-body-font-family` and `--lasuite-font-family` are read
- THEN each MUST start with `'Public Sans'` and none MUST contain `Marianne`
- AND the override file MUST declare the 400, 500 and 700 faces from `css/fonts/`
- AND every `--nldesign-border-radius*` token MUST be `0`

### Requirement: The renderer loads La Frankendesk as one self-contained file

`extends` is lineage, not a load instruction. A page with `frankendesk` active MUST load the
`lasuite` design-system stylesheets in the order `design-systems.json` declares, then
`tokens/frankendesk`, then `token-overrides/frankendesk`, then `tokens/dark/frankendesk` when dark
variants are on. It MUST NOT load `tokens/lasuite`. Because only one token file loads, the set
file MUST be self-contained, which is why the parity requirement above exists and is tested.

#### Scenario: Selecting frankendesk loads the lasuite bundle and one token file

- GIVEN an administrator has applied the `frankendesk` token set
- WHEN an authenticated page renders
- THEN the Thematiq stylesheets MUST include, in this order, every `lasuite` bundle stylesheet,
  `tokens/frankendesk`, `token-overrides/frankendesk` and `tokens/dark/frankendesk`
- AND `tokens/lasuite` MUST NOT be loaded

### Requirement: The public-portal layer

The set MUST declare the surfaces a public portal reads and the parent does not: a dark footer
(`--nldesign-color-footer-background` `#1b1b23` with white `--nldesign-color-footer-text`), the hero
foregrounds (`--nldesign-hero-title-color`, `--nldesign-hero-body-color`) for a hero band painted
in the primary colour, and the `--frankendesk-*` geometry and colour tokens for chrome, cards,
rhythm and the footer's brand column, headings, links and legal bar. Card body copy MUST use
`--frankendesk-card-body-color` (`#6b6b80`, 5.20:1 on white) and not the parent's muted grey
`#75758a`, which measures 4.499:1 on white and fails AA by a thousandth. Spacing values MUST sit on
Cunningham's 8px grid. These tokens are inert inside Nextcloud: nothing in the Nextcloud shell
paints them, so they change nothing there.

#### Scenario: The delta declares the portal surfaces

- GIVEN `frankendesk` is the active token set
- WHEN the portal-layer tokens are resolved on `:root`
- THEN `--nldesign-color-footer-background` MUST resolve to a colour with relative luminance below
  0.05
- AND `--frankendesk-card-radius` MUST be `8px`
- AND `--frankendesk-card-body-color` MUST resolve to `#6b6b80`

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

- GIVEN `frankendesk` is the active token set
- WHEN an authenticated page renders
- THEN the computed `background-image` of `#header .logo` MUST be a url ending in
  `img/logos/frankendesk.svg`, and that url MUST be served as an SVG
- AND its computed `mask-image` MUST be `none`
- AND its computed `background-color` MUST be transparent

#### Scenario: The header shows the dark mark in dark mode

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

- GIVEN `frankendesk` is the active token set and the page is in light mode
- WHEN each foreground/surface pair above is resolved on the page
- THEN each pair MUST measure at least 4.5:1

#### Scenario: Dark mode text reaches AA in both dark scopes

- GIVEN `frankendesk` is the active token set
- WHEN the page is in dark mode by OS preference, and again by an explicit dark theme
- THEN each foreground/surface pair above MUST measure at least 4.5:1 in both

#### Scenario: The footer stays a dark band in dark mode

- GIVEN `frankendesk` is the active token set and the page is in dark mode
- WHEN `--nldesign-color-footer-background` and `--nldesign-color-footer-text` are resolved on `body`
- THEN the footer background MUST have relative luminance below 0.05
- AND the footer text MUST measure at least 4.5:1 on it

## Known gaps

These are recorded, not required, and belong to other capabilities or need a decision:

- The parent's `--nldesign-color-text-muted` `#75758a` measures 4.499:1 on white (inherited from
  `lasuite`). This set keeps it for parity and uses `#6b6b80` for card body copy.
- The parent's status colours no longer match the ramp's status steps (see the first requirement).
- No public portal links the dark variant yet (portaliq `templates/site.php` explains why), so the
  dark values of the portal layer are reached only by a consumer that reads the tokens directly.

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
@e2e exclude Static resolution: tests/vitest/frankendeskWorkplace.spec.js measures every pair; rendered on a local Nextcloud 34 in both schemes
- GIVEN `css/token-overrides/frankendesk.css`
- WHEN its light values and its dark values are measured
- THEN every text pair MUST clear 4.5:1 and the field edge and the button outline 3:1
- AND both dark scopes MUST declare the same values

### Requirement: La Frankendesk's emblem reads in both schemes
The header MUST draw the set's emblem in the light scheme and its white variant (`img/logos/frankendesk-emblem-white.svg`)
in both dark scopes, 34 by 30px. The shipped dark logo and dark emblem MUST draw no ink under 3:1 on the dark bar or
page, other than the stitch drawn on the frames.

#### Scenario: The dark bar draws the white emblem
@e2e exclude Static file check: tests/vitest/frankendeskWorkplace.spec.js reads the sheet
- GIVEN the system dark preference scope of `css/token-overrides/frankendesk.css`
- WHEN `--frankendesk-workplace-emblem` is read
- THEN it MUST name `frankendesk-emblem-white.svg`
- AND both brand rules MUST draw it before `--nldesign-emblem-url`

#### Scenario: The dark logo reads on dark
@e2e exclude Static file check: tests/Unit/Service/ShippedDarkLogoTest.php and tests/vitest/frankendeskTokenSet.spec.js
- GIVEN `img/logos/frankendesk-dark.svg`
- WHEN its fills are measured on `#141414`, `#1e1e1e` and `#161616`
- THEN each MUST reach 3:1

### Requirement: La Frankendesk focuses with one ring
With the `frankendesk` set active, every focused link, button and field MUST show no outline and one 2px ring in
`--nldesign-focus-ring-color` (`#0a76f6` in light and dark) outside a 2px gap in the card colour.

#### Scenario: The ring
@e2e exclude Static file check: tests/vitest/frankendeskWorkplace.spec.js reads the sheet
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
@e2e exclude Static file check: tests/vitest/frankendeskWorkplace.spec.js reads the sheet
- GIVEN `css/token-overrides/frankendesk.css`
- WHEN the `#header::after` rule is read
- THEN it MUST draw `--frankendesk-workplace-band` from the bar's top edge, `--frankendesk-workplace-band-height` high
- AND `--header-height` MUST be 68px with the bar padded by the band's height

#### Scenario: The dark scheme follows the DSFR dark
@e2e exclude Static file check: tests/vitest/frankendeskWorkplace.spec.js reads the sheet
- GIVEN the system dark preference scope
- WHEN the workplace roles are read
- THEN the ground MUST be `#161616`, the card `#1e1e1e`, the link and button `#8585f6`
- AND the button text `#000091` MUST reach 4.5:1 on the button

#### Scenario: Other sets are unchanged
@e2e exclude Static file check: only the frankendesk set loads this file
- GIVEN any set other than `frankendesk`
- WHEN a page loads
- THEN none of these rules MUST apply

### Requirement: La Frankendesk's top bar shows the emblem and the workplace name
With the `frankendesk` set active, the brand block at the start of the top bar (thematiq's own and the apps'
brand bar) MUST draw the set's emblem without the wordmark, 30px high, and the line above the app's name MUST
be the theming name. The rules MUST be in `css/token-overrides/frankendesk.css`.

#### Scenario: The logo is the emblem alone
@e2e exclude Static file check: tests/vitest/frankendeskWorkplace.spec.js reads the sheet
- GIVEN `css/token-overrides/frankendesk.css`
- WHEN the brand block logo rules are read
- THEN both `::before` rules MUST draw `--nldesign-emblem-url` 33px wide and 30px high

#### Scenario: The caption is the theming name
@e2e exclude Static file check: tests/vitest/frankendeskWorkplace.spec.js reads the sheet
- GIVEN `css/token-overrides/frankendesk.css`
- WHEN the sheet is read
- THEN it MUST NOT set `--thematiq-brand-caption: slogan`

#### Scenario: Other sets keep their brand block
@e2e exclude Static file check: the rules are only in the frankendesk override file
- GIVEN any set other than `frankendesk`
- WHEN a page with the top bar loads
- THEN its logo and caption MUST look as before
