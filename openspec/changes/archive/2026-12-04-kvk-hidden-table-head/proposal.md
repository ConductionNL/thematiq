# A table head hidden for screen readers is no head in the kvk set

## Why
Board kvk/Dashboard draws its list cards ("Mijn werk", "Vragen van het KCC") without column headers; launchpad's kcc
page will set `hideHeader: true` on those object lists. CnDataTable then still renders a visually hidden
`thead.cn-data-table__hidden-head` for screen readers. kvk.css (a) styles every widget `th` with 10/14px padding and a
hairline, `!important` under an id, which outranks the library's zero-size reset, so the hidden head would draw a
strip; and (b) skips the list card's first-row rule for any table with `thead th`.

## What changes
`css/token-overrides/kvk.css`: both selectors read `thead:not(.cn-data-table__hidden-head) th`. A table with a drawn
head is unchanged (kvk/LpTeamLead "Termijnen in gevaar"). kvk set only.
