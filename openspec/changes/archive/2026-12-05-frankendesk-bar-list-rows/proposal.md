# The frankendesk start-page bar list as board LpTeamLead

## Why
compdiff frankendesk 20261205-0719, board LpTeamLead, cards "Werkvoorraad per adviseur" and "Doorlooptijd per
zaaktype": no line under the head (header.separator 0 vs 1), 8.7px from the title to the first row (board 19), rows
26px apart without rules, rounded 14px tracks and a norm mark. The board's .f-bar rows are 14px text on an 8px pad,
each under a 1px #eeeeee rule, a 180px label column, a square 10px track, the value 56px wide at 500.

## What changes
In `css/token-overrides/frankendesk.css` only, for a CnChartWidget bar list inside a launchpad widget: the library's
bar-list variables (gap 0, columns 180px 1fr 56px, track 10px square, value 500), each row 8px 0 under a 1px rule,
10px before the first rule, the track on the field grey, no norm mark, the avatar in the soft blue. No other set loads
this file.
