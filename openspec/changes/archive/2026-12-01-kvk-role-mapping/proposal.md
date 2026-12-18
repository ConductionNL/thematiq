---
kind: code
---

## Why

Ruben, 30 November 2026: "kvk.nl doesn't have a petrol header, investigate." The KVK set (#2081)
painted Nextcloud's top bar petrol (`#00526e`) and made magenta (`#aa418c`) the primary element.
kvk.nl draws a white menu bar under a magenta-to-orange band, a petrol wordmark, magenta main
buttons and blue links. The kvk/Kop and kvk/Dashboard boards draw the same, with petrol for the
selected entry. Neither choice came from upstream: KVK's token package 1.0.0 ships only the NL
Design System basis tokens and names no header, navigation or primary token. The bar was a local
override and the primary came from the set's `theming.primary_color`.

## What changes

- **The KVK set's role mapping.** Values stay KVK's upstream basis values; the set's local
  overrides map them onto Nextcloud's roles: a white top bar (`default.bg-document`) with petrol
  text and glyph icons (`accent-1`), petrol as the primary element (`accent-1`), magenta for the
  main button through the existing action colour (`action-1`), blue links (`action-2`), orange
  badges (`highlight`), a 4px control radius (`border-radius.sm`) and the magenta-to-orange band as
  the brand stripe (`action-1` to `highlight`, 6px). Regenerated with the token sync and its
  `--pin` option, so the next sync keeps them.
- **The page:** `theming.background_color` `#efefef` (`default.bg-subtle`, the boards' page), the
  hover wash on the same neutral step, and `css/token-overrides/kvk.css` so the page takes the
  workspace colour in the dark instead of staying light grey.
- **Generic: the workplace bar's app name reads the set's header colour**
  (`--nldesign-component-header-color`, falling back to the main text as before), like the bar's
  other glyphs. Only KVK declares that token today.
- **The KVK set's layout block:** the light workplace layout, the workplace top bar, the brand
  stripe on, along the top edge of the bar (the `brand_stripe_edge` option).
- **Generic: a set's reference page may carry hand-written notes.** `TokenReferenceService` adds
  `docs/reference/token-set-notes/<id>.md`, when it exists, between the page's summary and its
  tables. KVK's notes record the mapping with the evidence for each row. Any set may have notes.

## Capabilities

### Modified capabilities
- `token-reference`: a reference page carries the set's notes.

## Impact
- `css/tokens/kvk.css`, `css/tokens/dark/kvk.css`, `token-sets.json`
- `lib/Service/TokenReferenceService.php`, `docs/reference/token-set-notes/kvk.md`
- `css/header-workplace.css`, `css/token-overrides/kvk.css`
- Generated: `docs/reference/token-sets/kvk.md`, the contrast report, the shell catalogue, the
  coverage report, and the goldens that walk every shipped set
