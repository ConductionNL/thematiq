---
kind: code
---

## Why

compdiff kvk-Header (run 46648257740): the contacts button draws the workplace header's hollow contacts
glyph with two bars; board kvk/Header draws a card with a solid person (card-account-details).

## What changes

- KVK only (css/token-overrides/kvk.css): the contacts trigger's mask is the board's path. The
  workplace header (css/header-workplace.css) and every other set keep their glyph.
