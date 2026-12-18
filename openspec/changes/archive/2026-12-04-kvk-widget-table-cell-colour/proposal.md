# Proposal: kvk-widget-table-cell-colour

## Why
compdiff kvk 20261202-2158, board kvk/LpTeamLead "Termijnen in gevaar": table cell.color is rgb(0, 0, 0) live against
rgb(52, 52, 52) on the board (FLAG color). The kvk widget table rule sets the cells' size, padding and rule, not their
text colour, so the cells inherit black.

## What changes
The kvk set's widget table body cell (`#app-content-vue .cn-widget-wrapper .cn-data-table td`) takes the kvk default
text colour `--kvk-basis-color-default-color-default` (#343434). Only the kvk set's override file changes; other sets
are untouched. Cell content with its own colour (muted second lines, due dates, buttons) keeps it.
