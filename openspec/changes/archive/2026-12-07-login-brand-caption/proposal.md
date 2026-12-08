# Proposal: a brand caption beside the login logo; the Rijkshuisstijl set draws its SignIn board

## Why
Lane RHP (Ruben, 4 December 2026): the ministry demo's login is Nextcloud's standard card in English
("Log in to Nextcloud") with a small crown on a blue ribbon and Keycloak as a second button. The
board `rijkshuisstijl/SignIn` (design-system, screens-src/rijkshuisstijl/SignIn.dc.html) draws a split
page: the lint at the top of the form column with the organisation's name and a tagline beside it,
"Inloggen op de werkplek" with an intro line, the SSO button "Inloggen met je werkaccount" with its
note, "of", the form, and on the right two figure cards and the blue "Werkplek" block on a light
ground with the map. The light workplace already draws such a page for KVK from a set's `login`
block; two things are missing: the name beside the logo, and the set's layout and words.

## What changes
- **Generic: the login copy's `brand_name` and `brand_tagline`.** Two new keys of a `login` block
  (and of the administrator's `login_copy` override). `js/login-copy.js` draws them as a two-line
  caption beside the guest logo and marks the header `data-thematiq-login-brand`;
  `css/workplace-login.css` lays the header out as a row (centred on the card, at the start of the
  column with an aside), the caption in `--thematiq-login-brand-color` (default the main text
  colour). Nothing changes for a set or an override without the keys.
- **`token-sets.json`, set `rijkshuisstijl`**: `layout.workplace_layout: light` and a `login` block
  with the Rijk's own words in Dutch and English (title, intro, the SSO label, note and shield
  icon, field labels, Remember me off, "of", the device login, Storing en onderhoud). No
  organisation's name, figures or feature: those are one ministry's, and its demo sets them in the
  `login_copy` override (workspace-demo, setup `ministry`).
- **`css/token-overrides/rijkshuisstijl.css`**: on the login page with an aside the column starts at
  the window top so the lint hangs from it; the header is the Logo component's grid (`1fr 48px 1fr`,
  the caption in the third column 50px down, in lintblauw); the panel flat cool-grey 100 with a
  hairline, square cards without the accent line, the board's type sizes, the map as watermark;
  the panel ground in the dark is the scheme's darker wash. Tokens only.

## Capabilities
- `workplace-layout`: ADDED "The login copy may name the organisation beside the logo".

## Out of scope
The header (lane RHP item 2, its own change), the board's second footer link "Toegankelijkheid"
(the footer carries one link today), field label size and the outlined submit button (follow-up
after a measurement).
