# La Frankendesk's apps menu as board AppMenu

## Why
design-system #1300 added board frankendesk/AppMenu: one section "Apps" with each app's one-line purpose, the drag hint beside the heading, the office's own systems under "Systemen van het bureau" (always open, each in a new tab), "Appmenu instellen" and a count in the footer. The frankendesk set has no `app_menu` block, so live draws Nextcloud's plain grid without purposes, heading or footer texts.

## What changes
`token-sets.json` only: the `frankendesk` set gets an `app_menu` block with the options the kvk set already uses (groups with titles and descriptions, `hint` with `hint_place: title`, `external_title`, `external_open`, `settings_label`, `count`). No PHP, JS or CSS changes.

## Impact
Only pages rendered with the frankendesk set. KvK, Zuiddrecht and every other set read their own block (or none) and are untouched.
