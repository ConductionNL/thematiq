# The kvk set colours and spaces a table row mark as the board

## Why
nextcloud-vue#2629 adds a row mark (CnDataTable `rowMark`): a 4px bar at a row's start, coloured by state. Board
kvk/Dashboard draws it red (#bc3f38) when overdue, orange (#f56600) when due soon and petrol (#00526e) otherwise,
over the row's height inside its 12px padding, text 12px after it. kvk.css pads every widget cell 14px with
`!important`, which would put the text 2px into the bar's gap.

## What changes
`css/token-overrides/kvk.css`: `--cn-row-mark-overdue|soon|ok` from the kvk negative, warning and accent-1 border
tokens, `--cn-row-mark-inset: 12px`; a marked first cell in a widget starts its text after mark + gap. kvk set only;
tables without a mark are unchanged.
