# Proposal: Baarn's launchpad headings as the Lp boards draw them

## Why
The five launchpad boards with `ds=baarn` (LpToday, LpStart, LpDepartment, LpManagement1440,
LpIntranet1440) draw every heading the way baarn.nl does: light (300) in the blue. The measurement
of workspace-demo run 47293579488 flagged every card title and page title on those boards
(weight 300 vs 700, colour #1A7ABF vs #333, card titles on a 24px line vs 19.2px) and the card
corners (0 vs 12px) on four of them.

## What changes
- `css/token-overrides/baarn.css` section 6: launchpad card titles, the page title and the section
  headings in `--nldesign-color-primary` at weight 300; card titles on a 24px line; launchpad cards
  square.

## What does not change
No code and no other set: the file loads only with the `baarn` set.
