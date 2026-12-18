# Design: La Frankendesk widget card geometry

- **Override file only.** The rules sit next to the set's other widget rules; the kvk set has the
  same shape in its own override file (body inset by margin, ruled first row), copied here with the
  La Frankendesk values so neither file depends on the other.
- **Values from the board.** `.f-widget` pads 18px 20px inside a 1px line, `.f-widget-head` closes
  8px above the rows, `.f-sect` is 17px, `.f-item` carries `border-top: 1px solid #f0f0f3`, which is
  `--frankendesk-workplace-hover` (and its dark value in the dark scopes).
- **Exclusions as in kvk.** A chart, a table with a head of its own, and chromeless, borderless or
  flush cards keep their body.
