# A row mark opens a kvk list row at the card edge

## Why
Board kvk/Dashboard opens each list-card row with a 4px coloured bar at the card body's edge, the text 12px after it.
nextcloud-vue #2630 adds the bar as a cell (`widget: "mark"`). The kvk widget table pads every cell 14px inline
(board kvk/LpTeamLead), which would put the bar 14px in and the text 28px after it (compdiff kvk/Dashboard "Vragen van
het KCC" firstRowInsetLeft 35 vs 23).

## What changes
`css/token-overrides/kvk.css`: a widget table cell holding `.cn-cell-renderer__mark` has no inline padding and is 4px
wide; the cell after it starts 12px in. kvk set only; tables without a mark cell are unchanged.
