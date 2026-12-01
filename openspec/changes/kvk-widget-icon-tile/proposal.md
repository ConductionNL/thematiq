# The kvk set's card title icon on a tile

## Why
Board kvk/Dashboard draws each card's icon as an 18px petrol glyph on a 32px tile in the subtle accent fill with 4px
corners, 10px before the title. Launchpad cards can now carry a title icon (`content.titleIcon`, launchpad#2906).

## What changes
- `css/token-overrides/kvk.css`: a left title icon (`.cn-widget-wrapper__title-icon:first-child`) becomes a 32px tile,
  `--kvk-basis-color-accent-1-bg-subtle` fill, 4px corners, glyph in `--kvk-basis-heading-color`, 10px to the title.
- The kvk set only; cards without a title icon are unchanged.
