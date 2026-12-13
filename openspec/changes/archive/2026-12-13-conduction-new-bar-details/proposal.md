---
kind: code
---

## Why

The conduction Header board (design-system `screens-src/conduction/Header.dc.html`) draws details the
conduction-new set does not have yet: a hex mesh in the bar's right corner, a written create button "Nieuw"
in coral with a white plus, a white hexagon with the count on the bell, and a cluster of hexagons as the app
grid icon. The written create button in thematiq takes the open app's own label ("Nieuwe zaak"), while the
board writes the same word, "Nieuw", on every page.

## What changes

- A generic per-set option, read by js/header-create.js: `--thematiq-quick-add-generic-label: 1` makes the
  written button read "New" (translated) on every page, whatever the open app creates. Default off: every set
  keeps its label as before. Without `--thematiq-quick-add-labelled: 1` the option changes nothing.
- css/token-overrides/conduction-new.css turns on the written button, the generic label and the bell count,
  and draws the mesh, the hex count, the hex app grid icon and the button as the board does. Tokens only;
  the dark scheme follows the bar's tokens.
- The end of the bar follows the board's spacing (4px between the controls, the cobalt-600 divider 8px clear), and
  at 390px the account menu hangs from the bar under the account, its end edge on the bar's 16px end line.
