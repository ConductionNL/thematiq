# Delta: workplace-layout

## ADDED Requirements

### Requirement: A token set may shape the apps menu's sections and footer
A token set's `app_menu` block, and the administrator's `app_menu_config`, MAY carry `external_title`,
`settings_label` and `count` (texts by the login copy's rules), `hint_place` (only "title" acts) and `external_open`
(a JSON boolean; any other value MUST be ignored). Without them the apps menu MUST be drawn as before. With
`external_open` true, the external apps MUST NOT fold, MUST follow the apps under the section heading, and the fold
MUST count the apps only. `external_title` MUST replace the heading's text. With `hint_place` "title" the drag hint
(the block's `hint`, else the built-in one) MUST sit beside the title, the keyboard hint MUST stay available to
assistive technology only, and the footer MUST NOT show the hints. `settings_label` MUST replace the footer's menu
settings label. `count` MUST be shown at the footer's end with `{apps}` and `{systems}` filled with the shown apps and
external apps, and MUST follow a change of the shown entries.

#### Scenario: The KVK set ships the board's menu
@e2e exclude Pure service logic: PHPUnit tests/Unit/Service/AppMenuServiceTest.php reads the shipped manifest
- GIVEN the token set `kvk` and a Dutch request
- WHEN the menu is resolved
- THEN `externalTitle` MUST be "KVK-systemen", `externalOpen` true, `hintPlace` "title", `settingsLabel` "Appmenu
  instellen" and `count` "{apps} apps, {systems} systemen"
- AND the first group MUST list launchpad first and dossiq described as "zaken Handelsregister"

#### Scenario: A switch that is not a boolean is ignored
@e2e exclude Pure service logic: PHPUnit tests/Unit/Service/AppMenuServiceTest.php
- GIVEN an override with `external_open` "yes"
- WHEN the menu is resolved
- THEN `externalOpen` MUST NOT be returned

#### Scenario: The external apps stay open with a count
@e2e exclude Covered by vitest tests/vitest/appMenuBoardOptions.spec.js
- GIVEN the open menu with eleven apps, four external apps, `externalOpen`, `externalTitle` "KVK-systemen" and `count`
  "{apps} apps, {systems} systemen"
- WHEN it is arranged
- THEN no external app MUST be folded, the heading MUST read "KVK-systemen" and the footer MUST end with
  "11 apps, 4 systemen"

#### Scenario: Zuiddrecht's menu is unchanged
@e2e exclude Covered by vitest tests/vitest/appMenuBoardOptions.spec.js
- GIVEN a menu without the keys
- WHEN it is arranged
- THEN the external apps MUST fold behind the toggle, the hints MUST be in the footer and no count MUST be drawn
