# The frankendesk start-page table card from border to border

## Why
compdiff frankendesk 20261205-0835, LpTeamLead "Termijnen in gevaar": the table starts 33px into the card where the
board draws it 15px in (content.firstRowInsetLeft 33 vs 15), and it is 1186 wide where the board's is 1214. The board
draws this card as an .f-card with overflow hidden: the head on an 18px 20px 12px pad, then the table from border to
border with the 14px inset on its cells, and nothing under the last row. Live, launchpad's 0 18px 12px body pad holds
the table in.

## What changes
In `css/token-overrides/frankendesk.css` only: a launchpad card whose body holds an object table with a visible head
draws its head 12px above the table and its body without padding. No other set loads this file.

## Follow-up (compdiff frankendesk 20261205-0955)
The card measured unchanged (inset 33, width 1186): the start page's card is an object list
(`.cn-object-list-widget`), which the rules did not name; they keyed on `.cn-widget-object-table` only. Both rules
now name either table.
