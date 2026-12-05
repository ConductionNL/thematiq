# La Frankendesk: the start page's first row under the card head

## Why
compdiff frankendesk 20261205-1245: on LpToday and LpTeamLead the first row of the news cards sits 36.7px under the
title (boards 22 and 26) and the first bar of the bar lists 27.7px (board 19). The news list adds 10px of padding and a
second rule under the card body's own rule; the bar list adds 10px of padding and sits 18px in from the card side
(board 20). The LpTeamLead warning figure renders in Nextcloud's element warning #664700, not the set orange #b34000.

## What changes
In `css/token-overrides/frankendesk.css` only: the announcement list loses its 10px top padding and its first card's
rule; the bar list loses its 10px top padding and its card body runs 20px in; the greeting figures read
`--color-element-warning` as `--nldesign-color-warning`.
