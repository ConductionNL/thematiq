# kvk band cell end trim

## Why
Board kvk/LpStart draws its greeting band from the header bar's bottom edge (75px) to 338.6px: 263.6px. The kvk band is
the grid item's content box, risen 28px: four grid rows plus the rise give 300px, and 17px of it lies under the header
bar. compdiff flags band.h high.

## What changes
- kvk set only: the band rises 11px (it starts at the header bar's bottom edge); the content box keeps its top since
  its padding rises with it, so no text moves.
- The band ends `var(--lp-cell-end-trim, 0)` before its cell: launchpad's title option `cellEndTrim` (launchpad
  change title-cell-end-trim) sets it; left out, the band ends at the cell as before.

## Impact
kvk set only. kvk/LpTeamLead's band goes from 300 to 283px (board 279.6); its text does not move. Zuiddrecht and La
Frankendesk are untouched (the test checks no other set reads the variable).
