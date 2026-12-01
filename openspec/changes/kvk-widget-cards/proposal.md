# The kvk set draws its widgets as the boards do

## Why

Ruben (1 Dec 2026, lane KD extension, BUILD-BRIEF "Pixel-perfect rule"): the role start pages of the kvk story must
match the boards kvk/LpStart, kvk/LpTeamLead and kvk/Dashboard. The measurement of 1 Dec 06:30 UTC flagged the widget
style high: the boards draw flat white cards, square, with a 4px orange line on top and a petrol title in the heading
face; the page drew rounded cards (12-16px), no top line and grey Roboto titles.

## What changes

- `css/token-overrides/kvk.css` (loaded only while the kvk set is active) gets a widget block on the library's own
  class names (`.cn-widget-wrapper`): 1px hairline, 4px top line in the set's highlight colour, radius 0, no shadow; a
  header without a rule under it (20px 22px 8px); the title in the set's heading face and colour at 20px 700; the header
  link 14px 500.
- Every colour is a token of the set (`--kvk-basis-color-highlight-border-default`, `--kvk-basis-heading-color`,
  `--color-border`, `--color-main-background`), so the generated dark variant keeps up.
- Chromeless and borderless widgets are left alone.

Generic: the library and launchpad are untouched; Zuiddrecht and every other set keep their widgets exactly.
Corners of other cards stay with lane TQ (radius tokens).
