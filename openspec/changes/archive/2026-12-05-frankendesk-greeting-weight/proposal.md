# The frankendesk greeting bold on a 1.25 line, as board LpToday

## Why
compdiff frankendesk 20261205-0545, board LpToday: the greeting "Goedemorgen, Inês" draws 600 weight, a 38.4px line and
-0.32px tracking; the board's .f-h is 700, line-height 1.25 (40px at 32px) and no tracking. LpTeamLead's title is
flagged the same way.

## What changes
In `css/token-overrides/frankendesk.css` only: the title widget with figures draws its title at 700, line-height 1.25,
letter-spacing 0. No other set loads this file, so kvk, zuiddrecht and the rest are unchanged.
