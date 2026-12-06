# La Frankendesk: the case page's stage strip as the board draws it

## Why
compdiff frankendesk 20261205-1255, DqCase stage rows: the step name is 600 in rgb(58,58,58) (board 500 in
rgb(22,22,22)), steps 8px apart with no right pad (board 0 apart, 12px pad), bars rounded with the current step red.
Board DqCase `.f-step`: 6px bars, done #18753c, current #000091, open #dddddd; name 14px 500 #161616 (open #666666);
meta 12px #666666.

## What changes
In `css/token-overrides/frankendesk.css` only: the board-look stages bars take those values through the widget's own
`--cn-stages-bar-*` variables plus label/step rules. No other set loads the file.
