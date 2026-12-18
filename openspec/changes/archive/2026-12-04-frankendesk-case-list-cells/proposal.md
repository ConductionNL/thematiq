# The La Frankendesk case list draws board DqCases' card, row title, search and person chip

## Why
compdiff 20261204-0722 (workspace-demo Image run 47285433927) measured on Dossiq's "Mijn zaken" list: the list card
rounded 12px (board `.f-card`: square), the row title underlined in the text grey (board `.f-cell-link`: the ink
#161616, medium, no underline), the search field white in a 1px box (board `.f-field`: grey #eeeeee, no box, a 2px
dark underline) and the person chip's initials 600 on #f5f5fe (board: 700 on #e3e3fd).

## What changes
`css/token-overrides/frankendesk.css` only, so other sets are unchanged:
- `.cn-look-board .cn-table-container` square;
- the title column's link in `--frankendesk-workplace-ink`, no underline; blue and underlined on the hovered row;
- the board toolbar's search input in `--frankendesk-workplace-field`, no box, `2px` underline in
  `--frankendesk-workplace-field-edge`, square;
- the list's person chip initials 700 on `--frankendesk-workplace-soft`.
