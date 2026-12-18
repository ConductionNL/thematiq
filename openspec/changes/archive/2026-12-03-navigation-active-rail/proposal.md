---
kind: code
---

## Why

La Frankendesk v2 "tricolore" (design-system main, record `screens-src/frankendesk/tokens/frankendesk-v2.css`, board
Sidebar) draws the selected navigation entry as a straight 2px rail in the primary colour on the primary's light
tint, with a bold label. Neither existing style (`default`: Nextcloud's wash; `soft`: the accent tint without a
rail) draws that.

## What changes

- A third value of the generic layout option `navigation_active_style`: **`rail`**. It loads one conditional
  stylesheet, `css/navigation-active-rail.css`: the entry on `--nldesign-color-primary-light`, an inset rail of
  `--thematiq-navigation-rail-width` (2px) in `--nldesign-color-primary` on its inline start (mirrored for RTL),
  square, the label 700 in the primary. No colour literals.
- The admin page offers it ("Light tint with a straight rail"), the live preview loads it.
- The `frankendesk` set's layout block names `rail` instead of `soft`.

Generic: named by what it draws. The default stays `default`; `soft` is unchanged; only a set or admin that picks
`rail` gets it. kvk and zuiddrecht keep their values.
