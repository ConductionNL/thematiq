## ADDED Requirements

### Requirement: The apps menu may carry its own title
The `app_menu` block of a token set and the `app_menu_config` override MAY carry a text `title`
(a string or a per-language map). When it is set, the apps menu panel MUST show it as its heading
instead of "Apps"; when it is not set, the heading MUST stay "Apps". The override MUST win over
the set's value.

#### Scenario: A configured title names the panel
@e2e exclude Unit level: Vitest tests/vitest/appMenuBoardOptions.spec.js and PHPUnit AppMenuServiceTest
- GIVEN `app_menu_config` with `title` `{"nl": "Apps van de werkplek"}` and `hint_place` "title"
- WHEN a Dutch reader opens the apps menu
- THEN the panel's heading MUST read "Apps van de werkplek"
- AND the hint MUST sit beside it

#### Scenario: Without a title the panel keeps "Apps"
@e2e exclude Unit level: Vitest tests/vitest/appMenuBoardOptions.spec.js
- GIVEN no `title` in the set or the override
- THEN the panel's heading MUST read "Apps"
