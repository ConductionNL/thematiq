# A row mark opens a kvk list row at the card edge

## Why
Board kvk/Dashboard opens each list-card row with a 4px coloured bar at the card body's edge, the text 12px after it.
nextcloud-vue #2629 adds the bar as CnDataTable `rowMark` (object list `content.rowMark`), inside the first cell with a 16px start padding. The kvk widget table pads every cell 14px inline
(board kvk/LpTeamLead), which overrides that padding with `!important`, so the text would start 14px after the bar start, 2px past the bar (compdiff kvk/Dashboard "Vragen van
het KCC" firstRowInsetLeft 35 vs 23).

## What changes
`css/token-overrides/kvk.css`: the marked first cell (`td.cn-table-col--marked`) keeps the library's start padding (bar
plus 12px) over the kvk 14px, and the bar spans the row inside its 12px block padding (`--cn-row-mark-inset`). kvk set
only; tables without a row mark are unchanged. Replaces the rule for #2630's mark cell, reverted in favour of #2629.
