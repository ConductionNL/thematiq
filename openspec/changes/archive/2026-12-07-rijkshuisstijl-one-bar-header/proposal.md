# Proposal: the Rijkshuisstijl wears the one-bar workplace header

## Why
Ruben's rule of 4 December 2026 for every house style: the top bar is one bar, the logo, the
organisation and the app name at its left, the create button directly right of the search. thematiq
#2838 placed the pair for the sets with the workplace header; the `rijkshuisstijl` set named no
`header_style` and kept Nextcloud's own bar (lane RHP item 2). design-system #1348 (22f56762) draws
the board `rijkshuisstijl/Header`.

## What changes
- `token-sets.json`: the set's `layout` adds `header_style: workplace` (the brand block, the apps
  button, the search with the create button right of it, the bell, contacts and the person).
- `css/token-overrides/rijkshuisstijl.css`: the board's bar in the set's tokens: 72px plus a 2px
  lintblauw 300 rule (`--header-height: 74px`), the map 40 by 48 with the organisation (600) over the
  app's name (400), both 14.4px lintblauw; the apps button a 40px cool-grey 100 square; pins as 16px
  lintblauw links, the open one bold on a 4px line; the search 44px, square, lintblauw edge; the
  written create button (`--thematiq-quick-add-labelled`, own create actions only) in lintblauw,
  square, 16px bold; the bell's count on lintblauw. Every corner square.

## Capabilities
- `rijkshuisstijl-token-set`: ADDED "The set wears the one-bar workplace header".

## Out of scope
Every other set (no shared sheet changes). The app menu board (`rijkshuisstijl/AppMenu`) and the
create menu's entries (`app_menu.create_items`) are follow-ups after a measurement.
