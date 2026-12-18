# The frankendesk start-page news as board rows

## Why
compdiff frankendesk 20261205-0835: "Nieuws van het bureau" on LpToday and LpTeamLead draws a category filter and big
bordered cards (gapBelowTitle 9 vs 22, structure differs). The boards list each message as an .f-item row: a grey
category pill (LpTeamLead), the title 15px 500, the text 14px on a 1.5 line, the meta 13px muted, under 1px rules.
launchpad#3510 sets the frankendesk seed's news to one-column cards without a picture band.

## What changes
In `css/token-overrides/frankendesk.css` only: announcement cards inside a launchpad widget lose their edge, accent and
ground, sit under a 1px rule on an 11px pad 10px below the head, with the board's pill, title, text and meta. No other
set loads this file.
