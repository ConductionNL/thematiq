# La Frankendesk: a table's bordered next action in its own colour

## Why
compdiff frankendesk 20261205-1417, LpTeamLead: "Voorrang geven" in the Termijnen table has its 1px edge in the set
blue rgb(0,0,145) but its words in rgb(94,92,208), La Suite's violet brand-550. The La Suite tertiary button rule
colours the button and its spans with `--lasuite--contextuals--content--semantic--brand--tertiary` !important, which
outranks the `--cn-next-action-color` the Launchpad placement sets.

## What changes
In `css/token-overrides/frankendesk.css` only: a bordered next-action button sets that token to
`var(--cn-next-action-color, var(--frankendesk-workplace-link))`, so its words follow the host's colour. No other set
loads the file.
