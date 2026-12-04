# The La Frankendesk list page draws the v2 state tabs and segment switch

## Why
Board frankendesk/DqCases (v2 tricolore, design-system main) draws the case list's states as underlined
tabs with their counts in pills, and the "Van wie" segment switch with the pressed button filled blue.
Measured on 4 Dec (report frankendesk/20261204-0636): the frankendesk override layer still styles every
quick-filter strip as the v1 joined buttons and hides the counts, so the tabs the page asks for
(nextcloud-vue `quickFilterStyle: "tabs"`) draw as boxes without counts; the pressed segment is light
blue; the page title is semibold with negative tracking where the v2 `.f-h` is bold.

## What changes
- The v1 joined-button rules for quick-filter strips skip a strip drawn as tabs (`.cn-quick-filter-bar--tabs`).
- The frankendesk set sets the library's tab and segment variables on the page from its workplace tokens.
- The page title is 700 with no tracking.

Scoped to `css/token-overrides/frankendesk.css`: no other token set changes.
