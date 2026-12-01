# The kvk set's card title icon on a tile

## Why
Board kvk/Dashboard draws each card's icon as an 18px petrol glyph on a 32px tile in the subtle accent fill with 4px
corners, 10px before the title. Launchpad cards can now carry a title icon (`content.titleIcon`, launchpad#2906).

## What changes
- `css/token-overrides/kvk.css`: a left title icon (`.cn-widget-wrapper__title-icon:first-child`) becomes a 32px tile,
  `--kvk-basis-color-accent-1-bg-subtle` fill, 4px corners, glyph in `--kvk-basis-heading-color`, 10px to the title.
- The kvk set only; cards without a title icon are unchanged.
- Fix on development: #2440's 18px Dashboard title rule now sets `--cn-widget-title-size: 18px` on the cards of a
  ground-greeting page (the property #2439 introduced) instead of overriding the title, so `kvkWidgetCards.spec.js` is
  green again; the spec's title matcher no longer also matches `.cn-widget-wrapper__title-icon`.
