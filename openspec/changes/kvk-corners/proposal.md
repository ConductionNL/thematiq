---
kind: code
---

## Why

Ruben, 1 December 2026, on the KvK demo: "One of the things that stands out on all the pages is
rounded corners versus straight corners." The kvk boards draw controls at 4px, cards at 8px with a
1px hairline, and dashboard widgets, KPI tiles, detail header cards, the app navigation and the
content area square. With the KVK set active, Nextcloud and the Conduction apps drew the content
area as a floating card with 16px corners, cards and widgets at 12 to 16px, the board look's
buttons at 8px and dialogs at 6px.

## What changes

- **`css/token-overrides/kvk.css`, the KVK set's own override file**, gets the corners the boards
  draw, every one a radius and none a colour:
  - Nextcloud's container radii (`--nldesign-nc-border-radius-container`, `-container-large`) 8px;
  - dialogs and the app menu 8px (`--nldesign-component-dialog-border-radius`);
  - navigation entries square (`--nldesign-component-navigation-border-radius: 0px`);
  - the content area flush and square (`--body-container-margin` and `--body-container-radius` 0);
  - the board look's control and card radius 4 and 8 (`--cn-board-control-radius`,
    `--cn-board-card-radius`), the detail header card and KPI tiles square
    (`--cn-detail-header-card-radius`, `--cn-kpi-radius`);
  - dashboard widgets square: drawn by the widget style (#2413), which landed first.
- A vitest that pins those values to the board measurements, and asserts that no other set's
  override file changes.

Generic: everything goes through variables Nextcloud, thematiq and nextcloud-vue already read;
any set may say the same in its own override file. Nothing is added to shared CSS, so Zuiddrecht
and every other set keep their corners exactly.

Not in this change: the 4px top line on widgets and header cards (the widget style, lane KD and
lane DQ), the header search field's shape (item 4, the header).

## Capabilities

### Modified capabilities
- `token-sets`: a set's override file may set its corners per component kind.

## Impact
- `css/token-overrides/kvk.css`
- `tests/vitest/kvkCorners.spec.js`
- `docs/reference/token-set-notes/kvk.md`, `docs/reference/token-sets/kvk.md`
