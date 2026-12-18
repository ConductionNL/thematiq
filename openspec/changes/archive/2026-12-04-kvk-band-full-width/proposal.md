# The kvk greeting band is a real full-width box

## Why
compdiff kvk-LpStart read the greeting band as a 1240px card with a 1560px border on every side: the band was a spread
box-shadow of the grid item, which a measuring tool (and a screen reader's layout) sees as the item's own box. Board
kvk/LpStart draws a 1440px band with only a 1px line at the bottom.

## What changes
- kvk set only (`css/token-overrides/kvk.css`): the grid item content of a greeting with figures is the band itself.
  It reaches the window's sides (`--kvk-band-bleed`, half the window minus half the column) and rises
  `--kvk-band-rise` (28px) under the header bar; its padding brings the text back to the board's 1216px column; a 1px
  bottom border in the subtle border colour closes it. `#app-content-vue` clips the sideways overhang on such a page.
- The golden declarations hash of the kvk overrides is re-recorded (it was already stale on development).

Neutral for every other set: the file is the kvk set's.
