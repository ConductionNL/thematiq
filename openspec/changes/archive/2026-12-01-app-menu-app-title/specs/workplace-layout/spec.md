## MODIFIED Requirements

### Requirement: A token set may group the apps menu
A token set's manifest entry MAY carry an `app_menu` block with `groups`, `others_title`, `hint`,
`manage_label` and `external_title`. Each group MUST have a `title` and at least one app; an app is an id of lower
case letters, digits and underscores, with an optional `title` and an optional `description`; a group MAY carry a `link`
`{label, url}`, kept only with an http(s) address or a path on this server. Texts MUST follow the
login copy's rules (one string or a map per language). At most four groups of 24 apps MUST be
kept. An administrator MAY store the same shape in the app config key `app_menu_config`; its keys
MUST win over the set's, key by key. The groups MUST give the apps menu its default order (the
groups' apps first, in group order) and each app its second line (the `description`). A resolved
`external_title` MUST replace the title of the external apps section and MUST NOT appear in the page
state as a key of its own; without it the section keeps its own title. A resolved app `title` MUST replace the
app's own name on its tile in the apps menu and on its pin in the top bar; without it both keep the app's own name.

#### Scenario: Zuiddrecht ships the board's section
@e2e exclude Pure service logic: PHPUnit tests/Unit/Service/AppMenuServiceTest.php reads the shipped manifest
- GIVEN the token set `zuiddrecht` and a Dutch request
- WHEN the menu is resolved
- THEN the first group MUST be "Werk" with eight apps, dossiq described as "Zaken en Woo"
- AND its link MUST be "Mijn werkdag in launchpad" to `/apps/launchpad/`

#### Scenario: What may not be shown is dropped
@e2e exclude Pure service logic: PHPUnit tests/Unit/Service/AppMenuServiceTest.php
- GIVEN an override with an app id `Bad-Id`, a group without a title, an empty group and a `javascript:` link
- WHEN the menu is resolved
- THEN none of those MUST be returned

#### Scenario: The external section takes the configured title
@e2e exclude Pure service logic: PHPUnit tests/Unit/Service/AppMenuServiceTest.php
- GIVEN `external_title` `{"nl": "KVK-systemen", "en": "KVK systems"}`, one external app and an English request
- WHEN the menu is injected
- THEN the external section's title MUST be "KVK systems" and its note "opens in a new tab"
- AND the page state MUST NOT carry `externalTitle`

#### Scenario: An app carries the organisation's name for it
@e2e exclude Pure service and script logic: PHPUnit tests/Unit/Service/AppMenuServiceTest.php and Vitest tests/vitest/appMenuAppTitle.spec.js
- GIVEN `app_menu_config` with launchpad titled "Intranet" and launchpad pinned to the top bar
- WHEN the apps menu opens
- THEN launchpad's tile MUST read "Intranet"
- AND its pin in the top bar MUST be named "Intranet"
- AND an app without a title MUST keep its own name
