## MODIFIED Requirements

### Requirement: A token set may give an app its own icon in the apps menu
An `app_menu` block (the set's manifest entry or the administrator's `app_menu_config`) MAY carry `app_icons`, a map
of app id, or of external app key `external-<id>`, to `{path, stroke?}`: `path` 24px SVG path data, `stroke` a width
from 0.5 to 4. The override MUST win app by app and MUST NOT drop the set's icon of an app it does not name. An entry
with an invalid key or with anything but SVG path data in `path` MUST be dropped; a stroke out of range MUST be left
out. A kept icon MUST replace the app's own icon on its tile in the apps menu and on its pin in the top bar, drawn as
an outline at the stroke width or filled without one, in the colour the set gives that icon. Without `app_icons` every
app MUST keep its own icon.

#### Scenario: KvK draws the board's outline glyphs for its external systems
@e2e exclude Pure service and script logic: PHPUnit tests/Unit/Service/AppMenuServiceTest.php and Vitest tests/vitest/appMenuAppIcons.spec.js
- GIVEN the token set `kvk`, whose `app_icons` give `external-ubo-register` the board's two-person outline at 1.6
- AND an external app `ubo-register` with the library icon `key`
- WHEN the apps menu opens
- THEN the UBO-register tile MUST draw the outline at stroke 1.6, not the key
- AND an external app without a configured glyph MUST keep its own icon
