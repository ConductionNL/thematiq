# The frankendesk greeting figures on the board's value line and orange

## Why
compdiff frankendesk 20261205-0835: LpTeamLead and LpToday figure tiles draw the 26px value on a 28.6px line (board
.f-h 1.25: 32.5), and LpTeamLead's warning figure ("termijnen deze week") in Nextcloud's dark yellow rgb(102, 71, 0)
where the board draws the set's orange #b34000.

## What changes
In `css/token-overrides/frankendesk.css` only: the title widget's figures set the library's
`--cn-header-figure-value-line-height: 1.25`, and a warning-tone figure there sets `--cn-kpi-accent` to the set's
`--nldesign-color-warning`. No other set loads this file.
