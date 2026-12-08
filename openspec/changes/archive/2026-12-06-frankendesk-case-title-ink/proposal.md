# La Frankendesk: the case name in the ink

## Why
compdiff frankendesk 20261205-1255, DqCase page header: the case name is rgb(58,58,58) on a 33.6px line (board ink
rgb(22,22,22) on 36px) and the line under it is weight 300 (board 400).

## What changes
In `css/token-overrides/frankendesk.css` only: the board-look detail title takes the set ink on a 36px line and the
header line the regular weight. No other set loads the file.
