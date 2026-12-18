---
kind: code
---

## Why

compdiff kvk-Header (reports/kvk/20261201-1759) flags the pinned apps Intranet, Pipelinq and Agenda
petrol (rgb(0, 82, 110)) where board kvk/Header draws them in the body ink #343434. The set gives the top
bar petrol text, and `--color-main-text`, which the kvk pin rule reads, resolves to it inside the bar.
The same report measures 6px between the create button, the bell, contacts and the person (the workplace
default) where the board has 4px, and 6px between the search field and the create button where the board
has 16px.

## What changes

KVK only (css/token-overrides/kvk.css); no shared sheet and no other set changes:
- the pins that are not the open app: `--kvk-basis-color-default-color-default` (#343434);
  the open app keeps petrol on the light petrol with the magenta foot line;
- the bar's end with the written create button: `gap: 4px`, and the search field `margin-inline-end: 12px`
  (16px to the create button, the board's row gap).
