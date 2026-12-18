## ADDED Requirements

### Requirement: A grouped app without a navigation entry may link a tile of its own
An app of `app_menu.groups` MAY carry `href`, a path on this server (a leading slash; letters, digits, `_`, `-`, `.`
and `/`; no `//` and no `..`). Any other `href` MUST be dropped. When Nextcloud draws no tile for the app id, the apps
menu MUST add one tile linking to `href`, named by the app's `title` (else its id), with its description, configured
glyph and place in the groups. An app Nextcloud draws a tile for MUST NOT get a second one. Without `href` the menu
MUST add nothing.

#### Scenario: KvK shows Thema
@e2e exclude Pure service and script logic: PHPUnit tests/Unit/Service/AppMenuServiceTest.php and Vitest tests/vitest/appMenuAppIcons.spec.js
- GIVEN the kvk set, whose groups give thematiq the href `/index.php/settings/user/theming` and the title Thema
- AND thematiq has no navigation entry
- WHEN the apps menu opens
- THEN a Thema tile MUST link to `/index.php/settings/user/theming` with the thematiq glyph

#### Scenario: Only a local path is kept
@e2e exclude Pure service logic: PHPUnit tests/Unit/Service/AppMenuServiceTest.php
- GIVEN group apps with the hrefs `https://example.org/`, `//example.org/` and `/index.php/../x`
- WHEN the menu is resolved
- THEN none of them MUST carry an href
