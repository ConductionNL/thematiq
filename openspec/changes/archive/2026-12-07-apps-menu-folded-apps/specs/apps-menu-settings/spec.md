# Delta: apps-menu-settings

## ADDED Requirements

### Requirement: Named apps sit behind More
An administrator MAY name apps in `menu.folded`. The open menu MUST place every app it names
behind the fold toggle, after the other apps, and MUST draw the toggle ("More", unfolded
"Fewer") when such an app is shown, also when every other app fits above the fold. The
default MUST be an empty list, which leaves the menu as it was. A person MUST NOT be able to
set `menu.folded`.

#### Scenario: Folded apps behind More with room to spare
@e2e exclude the demo stack is being filmed and cannot be deployed to; proven by tests/vitest/appMenuSettings.spec.js (puts folded apps behind More even when every app fits above the fold)
- GIVEN 12 apps, 5 columns, 3 rows above the fold and `folded` deck and talk
- WHEN the apps menu opens
- THEN 10 apps MUST show, without deck and talk, and the More toggle MUST show
- AND after More, deck and talk MUST show after the toggle

#### Scenario: No folded apps
@e2e exclude the demo stack is being filmed and cannot be deployed to; proven by tests/vitest/appMenuSettings.spec.js (draws no More when nothing is folded and every app fits)
- GIVEN 12 apps, 5 columns, 3 rows above the fold and no `folded`
- WHEN the apps menu opens
- THEN all 12 apps MUST show and no More toggle

#### Scenario: Only the administrator sets it
@e2e exclude no person-facing control; proven by tests/Unit/Service/AppMenuSettingsTest.php (testFoldedAppsAreTheAdministratorsList)
- GIVEN `menu.folded` deck and decidiq set by the administrator
- WHEN the settings for a person are read
- THEN `folded` MUST be deck and decidiq
- AND a person saving `folded` MUST be refused
