# Proposal: kvk-widget-table-name-cell

## Why
Board kvk/LpTeamLead names each row of "Termijnen in gevaar" at 500 (the case type), its number under it at 400.
Live, the first cell reads at 600 (compdiff kvk-LpTeamLead table cell weight 600 vs 500, the remaining high flag on
the table).

## What changes
kvk.css: in a widget table with a visible head of its own, the first body cell and its text are set at 500, its muted
second line (`.cn-table-cell__secondary`) keeps its own weight. List cards (hidden head) and every other set are
untouched.
