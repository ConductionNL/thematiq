# La Frankendesk: the case page's secondary button words in the link blue

## Why
compdiff frankendesk 20261205-1255, DqCase: "Aanvulling vragen" has its 1px edge in the set blue rgb(0,0,145) but its
words in rgb(83,79,194), La Suite's violet brand-600. The La Suite system sheet colours every descendant of a secondary
button (`.button-vue--secondary *`) with `--lasuite--contextuals--content--semantic--brand--secondary` !important, and
the label inherits the wrapper's colour.

## What changes
In `css/token-overrides/frankendesk.css` only: the board-look detail header's secondary button sets that token to
`--frankendesk-workplace-link`, so wrapper and label are the blue the board draws. No other set loads the file.
