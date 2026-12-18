# The La Frankendesk today column and app tiles

## Why
compdiff on La Frankendesk (frankendesk#19, run 46651653677) flags every LpToday card on width: launchpad runs
its grid across the window (column about 1348px) where board LpToday centres a 1280px column 32px in from its
sides (1216px). The greeting band still carries the card's line and corners, and the app tiles are blocks of
app colour without a line where the board draws white tiles under a hairline.

## What changes
- `css/token-overrides/frankendesk.css` only: the launchpad container is a 1280px column with 24px padding plus
  launchpad's 8px item margin; the widget wrapper inside the greeting band draws no line, corners or fill; a
  labelled app tile is white under a 1px line with 4px corners, a 28px violet icon and a 14px medium name.

## Impact
Only the `frankendesk` set loads this file. Every other set, Zuiddrecht and KvK included, is untouched.
