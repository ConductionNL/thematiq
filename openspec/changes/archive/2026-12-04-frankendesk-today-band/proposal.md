---
kind: code
---

## Why

Board frankendesk-LpToday opens the Today page on a white band across the window, under a 1px line: the
date 14px subtle, "Goedemorgen, Inês" 32px semibold, a 16px sentence, and four figure tiles (ground grey,
1px line, 4px corners, value 26px violet, caption 13px). compdiff on the La Frankendesk demo (frankendesk
run 46641879833) flags the live greeting card for size, colour, font size and insets. Launchpad's seed now
places its title widget with figures there (launchpad feat/frankendesk-today-band); this styles it.

## What changes

- **`css/token-overrides/frankendesk.css`**: the band (as the kvk set draws its own, with this set's
  workplace tokens), its text, and the figure tiles through the header widget's own CSS variables.
- A vitest pins the rules.

Generic: nothing changes in shared CSS. Only the `frankendesk` set loads this override.
