# La Frankendesk: the "Wat nu?" card square

## Why
Ruben banned (5 Dec 2026) an accent edge that bends round a rounded corner. compdiff frankendesk 20261205-1255
(DqCase live PNG) shows the "Wat nu?" next-step card with 12px corners and its 4px inset primary edge curling round
them: the board look sets `border-radius: 12px` on `.cn-next-step-card--board`, so the set's `--cn-surface-radius: 0`
does not reach it.

## What changes
In `css/token-overrides/frankendesk.css` only: every `.cn-next-step-card` in the content area draws radius 0. No other
set loads the file. The library fix for every app is lane KC's (nextcloud-vue development).
