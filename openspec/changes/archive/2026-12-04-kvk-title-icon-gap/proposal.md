# The kvk title icon tile sits 10px before the title in every chrome

## Why
compdiff on board kvk/Dashboard (kvk-demo#8, job 142570270927) flags `header.titleInsetLeft` 73 vs 65 on every card
with a title icon. Launchpad draws its cards with the Nextcloud dashboard chrome (`chrome="nc-dashboard"`), whose
header row has a 16px gap; the kvk tile assumed the default 8px gap plus a 2px margin.

## What changes
- `css/token-overrides/kvk.css`: a header row that starts with a left title icon gets a 10px gap; the tile's own
  margin goes to 0. Same 10px in the default chrome (8 + 2 before), so nothing else moves.
- The kvk set only; cards without a title icon keep the chrome's gap.
