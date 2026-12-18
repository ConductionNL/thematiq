# A pinned app that fits stays in the bar

## Why
compdiff 20261205-0451 (workspace-demo Image run 47479176674, thematiq 3458fe9) measured board Header of La Frankendesk on
`/apps/dossiq/cases` without the Agenda pin, although Ines has four apps pinned (launchpad, files, dossiq, calendar)
and the bar had room. `bar.fold` in `js/app-menu.js` gives the pin row the sum of its pins' `offsetWidth`. That value
is rounded to whole pixels. The current pin is bold, so Dossiq draws 72.3px and reads as 72; Vandaag 85.3 reads 85.
The sum came out 0.3px under the drawn width, the row wrapped its last pin to the clipped second line, and the fold
marked it hidden and inert.

## What changes
- `bar.fold` sums each pin's drawn width (the larger of `offsetWidth` and `getBoundingClientRect().width`) before it
  rounds the row up to a whole pixel.
- No option: this is a bug fix. A pin that fits is no longer folded in any house style; nothing else moves, since a
  row that already fitted gets the same or a sub-pixel wider width.
