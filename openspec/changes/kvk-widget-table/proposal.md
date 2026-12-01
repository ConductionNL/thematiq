# Proposal: kvk-widget-table

## Why
Board kvk/LpTeamLead draws "Termijnen in gevaar" as a table with a white head in 13px 500
muted text and 15px body cells divided by a rule in the page ground colour (the kit's
`.k-th` / `.k-td`). A widget's CnDataTable paints its head on `--color-background-dark` with
library padding, so compdiff flags the head background, weights and borders.

## What changes
The kvk set's override file styles a CnDataTable inside a widget card as the kit does. Only
tables inside `.cn-widget-wrapper`; list pages keep their own look. Other sets are untouched.
