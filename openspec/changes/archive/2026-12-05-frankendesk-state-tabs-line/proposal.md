# The frankendesk state tabs at the board's height and line

## Why
compdiff frankendesk run 47493445284, board DqCases: the state tabs draw 40px high with a 15px line; the board's .f-tab is 40px plus a 2px edge (42) with the words on an 18px line.

## What changes
`css/token-overrides/frankendesk.css` only: `--cn-quick-filter-tab-height: 42px` on the board-look page and `line-height: 18px` on its tabs. No other set loads the file.
