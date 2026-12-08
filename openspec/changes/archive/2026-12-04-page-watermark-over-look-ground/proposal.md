# The page watermark stays visible on a dashboard with a look ground

## Why
Ruben (2 Dec 2026): the subtle KVK watermark has disappeared from the screens. Cause: launchpad paints a dashboard's
look background (#efefef on the KCC page) on `.launchpad-container`, a child of the content panel. The page watermark
is the panel's own negative z-index `::before`, so every opaque ground inside the panel covers it. #2628 then carried
that ground to the window's sides, which hid the last visible part (local measure 20261202-0756 still shows it in the
right gutter of kvk/Dashboard; after #2628 it is gone).

## What changes
- `css/page-watermark.css` (generic): while the sheet is loaded it sets `--thematiq-page-watermark-display: flex` on the
  body. Nothing in the generic sheets reads it; a set's own sheet may use it to draw the same mark on a ground of its
  own, and draws nothing while the option is off.
- kvk set only (`css/token-overrides/kvk.css`): a launchpad dashboard region with a look background draws the page
  watermark as its own `::after`, over its look ground and under its cards, at the same fixed place, size and opacity
  as the panel's mark, so both join seamlessly. Hidden in the dark and on paper, as the panel's mark.
- Zuiddrecht, La Frankendesk and every other set: unchanged (they do not read the new variable).
