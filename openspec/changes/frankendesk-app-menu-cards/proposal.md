---
kind: code
---

## Why

The local La Frankendesk measurement (reports/frankendesk/20261201-1841) flags board AppMenu 35 high: the live
menu draws the shared workplace rows (a 40px violet icon chip beside the name, 68px tiles, 10px corners) where
board AppMenu (design-system main 7783270, screens-src/frankendesk/AppMenu) draws La Suite's cards, four to a row:
a 1px hairline, 4px corners, a 44px light violet icon ground with a 26px violet outline glyph over the name (15px
medium) and the purpose line (12px muted), all centred. The panel is 760px with 4px corners, the systems sit under
a dashed violet seam. The same report measures the bell glyph violet where board Header draws it in the text colour.

## What changes

- **`css/token-overrides/frankendesk.css`**: the menu panel, cards, icon grounds, open app, external systems,
  section seam, headings and footer as the board draws them, every colour a `--frankendesk-workplace-*` token; the
  bell glyph in the text colour.
- **`token-sets.json`**: the frankendesk set's `app_menu.app_icons` gives its eight apps the board's outline glyphs
  (the generic option of app-menu-app-icons).
- A vitest pins the rules and the glyphs.

Generic: no shared CSS, JS or PHP changes. Only the `frankendesk` set loads its override file and its `app_menu`
block, so kvk, zuiddrecht and every other set keep their menu and bell.
