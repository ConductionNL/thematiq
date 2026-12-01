# Design

- Scope: `#launchpad-app .launchpad-container`, so only launchpad dashboards follow; other apps' grids keep their margins.
- The column: `max-width: 1280px; margin-inline: auto; padding-inline: 22px; box-sizing: border-box`. With the item
  margin of 10px the first card starts 32px inside the column, as the board's `main` (max-width 1280, padding 32).
- The gap: GridStack writes `--gs-item-margin-*` inline on the grid element; the set redeclares them with `!important`,
  which wins over an inline declaration without it. The cell height and the row placement are unchanged.
- The board draws 28px between rows and 20px between columns; GridStack has one margin, so rows also get 20px.
- Greeting band full-bleed (the board's band spans the window) is not part of this change.
