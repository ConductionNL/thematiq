# The kvk set's widget body inset

## Why
The kvk boards pad a widget card 20px 22px 8px. compdiff on kvk/Dashboard (kvk-demo, 1 Dec 09:47 UTC) measured every
card's text 4px further out (inset 19 vs 23) and its foot 4px taller (12 vs 8): the library pads the body 16px.

## What changes
- `css/token-overrides/kvk.css`: a card body that has padding (not chromeless, borderless, flush or a table) pads 20px
  inline and 12px at the end. The kvk set only.
