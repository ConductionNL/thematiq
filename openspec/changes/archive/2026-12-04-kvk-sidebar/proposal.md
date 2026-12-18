---
kind: code
---

## Why

Ruben, 1 December 2026: the KvK demo's app navigation must match board kvk/Sidebar. Measured on
the demo (compare-report, 1 Dec 06:30 UTC): the create button was Rijkshuisstijl blue `#154273`
(the light layout reads `--nldesign-color-button-primary-background`, which the KVK set does not
declare, so the NL Design default won), 34px; the entry you are on was a 16% petrol wash with dark
text; the count badge was red; section labels 600 at 0.02em. The board draws a magenta 42px
button, a `#e6f2f5` entry with a petrol 500 label and a straight 3px petrol line, orange 22px
badges with dark figures, 12px 500 capitals at 0.06em in `#757575`, and 40px rows in 15px.

## What changes

- **`css/token-overrides/kvk.css`, the KVK set's own override file**, gets a sidebar block. Every
  colour is a token the set already declares: the action colour (`--nldesign-color-action`, -hover,
  -text) for the create button, the primary and its light tint for the selected entry, the set's
  badge tokens for the counts, `--kvk-basis-color-default-color-subtle` for section labels.
- A vitest that pins the block to the board and checks that no colour literal is added.

Generic: nothing is added to shared CSS. Any set can say the same in its own override file;
Zuiddrecht and the other sets load their own file, so their sidebar does not move.

## Not in this change

- The navigation width (board 264px): a layout option (`navigation_width`) of the set, which moves
  the PHP layout goldens; its own small change.
- Section names, items and saved views (HANDELSREGISTER, Ondernemingen, "Termijn deze week"):
  Dossiq configuration and seed data, not thematiq.
