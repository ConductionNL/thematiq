# kvk: a dashboard's look ground reaches the window's sides

## Why
compdiff kvk/Dashboard (local measure 20261202-0756): page background rgb(239,239,239) on the board, white on live.
Launchpad draws the KCC page's look background (#efefef) on the dashboard region, and the kvk set narrows that region
to a centred 1280px column (THE START PAGE COLUMN), so the window's sides stay white.

## What changes
- kvk set only (`css/token-overrides/kvk.css`): a launchpad dashboard region that carries `--launchpad-look-background`
  (launchpad change kvk-kcc-board-flags) paints that colour from the window's left edge to its right edge, behind its
  cards; the content area clips the overhang.
- No other set changes; a dashboard without a look background sets no variable and keeps its white sides.
