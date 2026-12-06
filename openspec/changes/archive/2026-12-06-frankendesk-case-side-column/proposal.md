# La Frankendesk: the case page's side column

## Why
compdiff frankendesk 20261205-1245, DqCase: the side cards Termijn, Gekoppeld and Notitie are 300px wide (board 360)
and their titles grey rgb(102,102,102) (board ink rgb(22,22,22)). The board look mutes side card titles to a label;
board DqCase titles them as every other card (.f-sect).

## What changes
In `css/token-overrides/frankendesk.css` only: the board-look side column is 360px wide and its card titles take the
set ink. No other set loads the file.
