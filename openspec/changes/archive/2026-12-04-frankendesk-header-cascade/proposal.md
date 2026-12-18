# The La Frankendesk header rules win the cascade

## Why
compdiff 20261204-0722 (workspace-demo Image run 47285433927, thematiq 98e6ac2) still measured the logo 18px in,
the pinned apps 36px high with the light fill and 600, although `frankendesk-header-board-sizes` set 26px, 40px and
700. Two earlier sheets win: the La Suite element sheet pads `#header` `18px !important`, and
`css/header-hairline.css` loads after the set's sheet with the very same pin selectors. The same measure flagged the
user name in the text grey (board: ink), the initials 600 (board: 700), the apps menu titles 600 and 500 (board: 700)
and the external entries' names in the text grey (board: ink).

## What changes
`css/token-overrides/frankendesk.css` only, so other sets are unchanged:
- the bar's start `padding-inline-start: 24px !important` (the logo 24px in, as the board);
- the pin rules start `:root body:not(#body-login) #header:not(#x)` to outrank the hairline sheet;
- the user name in `--frankendesk-workplace-ink`, the avatar's initials 700;
- the apps menu title and section headings 700, the external entries' names in the ink.

## Decisions to confirm
- Board Header draws Dossiq's pin unselected on Dossiq's own page, board AppMenu draws it bold blue over a line. The
  set follows AppMenu (the open app is marked); Header's `current` flag stays as a board difference.
