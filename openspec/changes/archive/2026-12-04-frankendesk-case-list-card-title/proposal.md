# The La Frankendesk case list's card and row title reach the live list

## Why
compdiff 20261204-0957 (workspace-demo Image run 47307481589, thematiq 84d7654 which carries #2864) still measured
Dossiq's "Mijn zaken" list card rounded 12px and the row titles underlined in the text grey (#3a3a3a), where board
DqCases draws a square `.f-card` and the title in the ink (#161616) without an underline. #2864's selectors missed the
live DOM: the index page's card is `.cn-index-page__main--table` (rounded with `--cn-board-card-radius`), and the
board look underlines the title cell `td.cn-table-col--title` itself, not a `.cn-cell-renderer__link` inside it.

## What changes
`css/token-overrides/frankendesk.css` only, so other sets are unchanged:
- `--cn-board-card-radius: 0` on the set's board-look root, and `.cn-index-page__main--table` square;
- the title cell (and a link inside it) in `--frankendesk-workplace-ink` without an underline; blue and underlined on
  the hovered row.
