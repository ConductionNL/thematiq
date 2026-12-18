# The kvk set's Nextcloud dashboard cards

## Why
Board kvk/Dashboard draws its card titles at 18px (kvk/LpStart and kvk/LpTeamLead draw 20px), each card's link in the
header in the link blue (action-2) and closes that link on a 14px chevron in the action colour (action-1). The widget
cards drew every title at 20px and the link in the primary colour without a chevron.

## What changes
- `css/token-overrides/kvk.css`: widget header links in `--kvk-basis-color-action-2-color-default` (all kvk boards draw
  links in it).
- On a launchpad page that holds a ground header (`#launchpad-app:has(.cn-header-widget--ground)`, the Nextcloud
  dashboard look): card titles 18px; a header link that is not in the footer is an inline flex with a 14px chevron after
  it, masked from an inline SVG and filled with `--kvk-basis-color-action-1-color-default`.
- The kvk set only; Zuiddrecht and the other sets are untouched.
