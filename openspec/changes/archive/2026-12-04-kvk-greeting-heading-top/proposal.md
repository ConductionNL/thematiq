# The kvk greeting heading opens where the board opens it

## Why
compdiff kvk/Dashboard (kvk-demo#8, job 142570270927): pageHeader `titleY` 128.8 vs 139. The board's header block
starts 40px under the bar; launchpad's title widget centres its text in a two-row grid cell, 10px higher.

## What changes
`css/token-overrides/kvk.css`: launchpad's title widget in greeting-heading mode (without figures) gets 20px padding
on top, which moves its centred text 10px down. kvk set only; the bands with figures (kvk/LpStart, kvk/LpTeamLead)
and every other set are unchanged.
