# Proposal: the La Frankendesk page watermark

## Why
The La Frankendesk boards LpToday and DqCases (design-system #1297) draw the set's own illustration,
a baguette, a wedge of cheese and a pretzel, tone on tone in the grey ground bottom right, behind every
card. Live, the frankendesk set draws nothing there. Ruben (1 Dec 2026): the EDIC picture of a baguette,
cheese and pretzel belongs in the project as our own SVG and on the grey theme's background.

## What changes
- `img/illustrations/frankendesk-trio.svg` (colour) and `frankendesk-trio-tone.svg` (brand-050..200): original
  artwork, the same files the design system carries under `screens-src/frankendesk/illustrations/`.
- The frankendesk set switches the generic `page_watermark` layout option on (`layout.page_watermark: "1"`)
  and names the tone variant, its box and its opacity in `css/token-overrides/frankendesk.css`.
- Nothing else: `css/page-watermark.css` already hides the mark in a dark theme and on paper and keeps it
  under every card; every other set leaves the option off and loads nothing.

## Out of scope
The other La Suite refinements of #1297 (gray-550 muted text, pill counters, the double focus ring, the dark
surfaces) are the next change of the set.
