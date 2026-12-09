---
kind: code
---

## Why

compdiff kvk-Header (reports/kvk/20261201-1759) misses the pinned app "Mail" and measures the search
field 189px wide where the board draws 205px, with an empty 87px gap after "Agenda". The Mail pin is
not missing: it is laid out but folded (`data-thematiq-folded`, hidden), and the pin row keeps the width
it asked for before the web font loaded. The fold (js/app-menu.js `bar.fold`) runs on a ResizeObserver
of the row only. When the bar is already too narrow, the row is clamped by the flex layout, so pins that
narrow once Roboto has loaded change their own size but not the row's: the fold never runs again, the
row keeps the stale (too wide) width, the search field gives way and the last pin stays folded.

## What changes

- Generic (js/app-menu.js): the same ResizeObserver also watches every pin, re-observed on each render,
  so a change of a pin's size runs the fold again, which writes the row's true width and unfolds what fits.
- No set gets a new look: a bar that fits shows every pin, as it already did once the fold re-ran.
  Zuiddrecht, frankendesk and every other set: identical on a settled page; only a stale fold is corrected.
