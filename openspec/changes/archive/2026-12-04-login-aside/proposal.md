---
kind: code
---

## Why

Board kvk/SignIn (Ruben, 1 December 2026, item 8 of the KvK pixel pass) draws the login page in two
columns: the form on white in a 560px column on the left (logo, intro, SSO, form, footer under a
hairline), and on the right a panel in the primary's light tint with two figure cards ("1.248 nieuwe
inschrijvingen", "1,6 dag") and a petrol feature block ("Werkplek"), with the brand band along the
top of the window. Thematiq drew a single centred card with the band on the card.

## What changes (generic)

- A `login` block may carry `aside`: `figures` (a list of `{label, value, caption}`, at most four)
  and `feature` (`{eyebrow, title, text}`), every value a string or a language map, like every other
  login value. `LoginAside` reads it; `LoginCopyService::resolveCopy` passes it on as `aside`, from
  the set and from the administrator's override.
- `js/login-copy.js` draws it as `<aside class="thematiq-login-aside">` after the page, text only,
  once, and marks the body `data-thematiq-login-aside`.
- `css/workplace-login.css`: with that mark and from 1024px wide, the page runs in two columns (form
  column 560px, start-aligned at 72px, no card; footer at its foot under a hairline; intro title 40px,
  intro line 18px light); the aside fills the rest. Below 1024px the aside is hidden and the card
  stays. Colours are scheme and set tokens only; a set names the figure cards' bottom line in
  `--thematiq-login-aside-accent` (default the primary).
- `css/brand-stripe.css`: with an aside, the login stripe runs along the top of the window instead of
  the card's top edge (it still follows the set's stripe placement).

## How KVK configures it

- `token-sets.json`, kvk `login.aside`: the two figures and the "Werkplek" feature from the board,
  Dutch and English.
- `css/token-overrides/kvk.css`: `--thematiq-login-aside-accent:
  var(--kvk-basis-color-highlight-border-default)` (orange) on `body#body-login`.

Zuiddrecht and every set without an `aside` are unchanged: nothing matches without the body mark.
