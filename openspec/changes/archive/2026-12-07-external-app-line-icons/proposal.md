# Proposal: line icons in the external apps' icon library

## Why
La Frankendesk's board AppMenu draws its systems' glyphs as outlines: Keycloak a shield, the staff portal a person.
The icon library offers only filled `shield` and `people`, so compdiff 20261205-0949 flagged both tiles
`iconStyle outline vs filled` (two of the board's four high flags).

## What changes
- `AppMenuExternalApp::LINE_ICONS`: `shield-line` and `person-line`, the board's 24px outline paths. They join
  `icons()` and, being neither LIBRARY nor BOARD_ICONS, `strokeIcons()`, so the menu and the settings page draw them
  as a line.
- workspace-demo's frankendesk seed picks them for Keycloak and Personeelsportaal (separate PR).

## Impact
Generic: any administrator can pick the two new icons in Menu settings. No existing icon changes, so menus that use
`shield` or `people` look the same.
