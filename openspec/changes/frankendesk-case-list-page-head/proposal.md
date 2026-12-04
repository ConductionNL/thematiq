# The La Frankendesk case list's page head as board DqCases

## Why
compdiff 20261204-1136 (workspace-demo Image run 47323887564) measured Dossiq's "Mijn zaken" list with its title at
x 315 (board 296) on a 33.6px line (board 36), the breadcrumb under the title and the count line 24px below it (board:
the trail "Dossiq · Gedeelde werkplekken" above the title, the count line 6px under it). La Suite's system draws the
content area as a white card 22px in with rounded corners and a navigation toggle over its corner; board DqCases has
the list on the grey ground, its `<main>` padded 28px 32px 48px.

## What changes
`css/token-overrides/frankendesk.css` only, so every other set is unchanged:
- a content area holding an index page is flat (no margin, no radius, no fill) and the navigation toggle is hidden
  from 1024px;
- the index page is padded 24px 32px 48px (plus the board look header's 4px);
- the header trail moves above the title, 13px in the subtle grey, without the current crumb; the title takes a 36px
  line, the count line 15px in the text grey; the header buttons sit at the foot of the three rows.
