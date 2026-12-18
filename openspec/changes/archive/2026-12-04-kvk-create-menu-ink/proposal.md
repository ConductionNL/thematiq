---
kind: code
---

## Why

compdiff of the KvK demo against boards kvk/Header and kvk/CreateMenu (report 20261203-0634): the
create button's plus is petrol on the magenta square (board: white), the menu's entries are petrol
(board: the body ink #343434), the menu hangs 7px over the bar (board: 3px), and the outlined
entry icons (envelope, page, calendar, person) render as solid blocks. The NL Design header rules
paint every header-end svg in the header colour and fill it with that colour (`!important`), which
outranks the set's white and the icon's `fill="none"`.

## What changes

- Shared (js/header-create.js): a stroked icon in the create menu carries the class
  `thematiq-icon-line`, a hook a set's sheet can keep unfilled. No shared CSS changes (the shared
  header sheet is on the layout budget every Zuiddrecht page pays).
- KVK (css/token-overrides/kvk.css): line icons unfilled, the plus white on the magenta square, the
  entries in the body ink, the menu 4px lower.

Zuiddrecht and the other sets draw the same as before.
