# La Frankendesk: the start page column 32px in, as the boards

## Why
compdiff frankendesk 20261205-1417, LpToday and LpTeamLead: every card starts at x 108 and the row runs 1224 wide,
where the boards draw x 112 and 1216 (Nieuws van het bureau 810.7 wide vs 800, flagged). The set pads the 1280px
column 24px (plus the 8px item margin = 32px), but Launchpad's `#content.app-launchpad .launchpad-container
{ padding-inline: 20px }` outranks `#launchpad-app .launchpad-container`.

## What changes
In `css/token-overrides/frankendesk.css` only: the same 24px from 641px up with a selector that outranks Launchpad's.
The phone keeps Launchpad's 8px. No other set loads the file.
