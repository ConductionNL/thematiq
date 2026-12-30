## ADDED Requirements

### Requirement: A person collapses the navigation to a column of icons

A person SHALL be able to fold the app navigation of every app to a 68 px column of icons. The choice SHALL be kept per browser and SHALL apply from the first frame of the next page, and another tab SHALL follow it.

#### Scenario: Collapsed in one app, collapsed in the next
- **GIVEN** Files in a 1440 px window
- **WHEN** the person collapses the navigation and opens Calendar
- **THEN** Calendar's navigation is the column of icons from its first draw, and the button says "Expand menu" with `aria-expanded="false"`

#### Scenario: Settings open the navigation
- **GIVEN** a collapsed navigation with settings at the bottom
- **WHEN** the person clicks the settings icon
- **THEN** the navigation opens and shows the settings

#### Scenario: Other tabs follow
- **GIVEN** two tabs of the same browser
- **WHEN** the person collapses the navigation in one
- **THEN** the other collapses too

#### Scenario: A narrow window keeps Nextcloud's panel
- **GIVEN** a collapsed choice and an 800 px window
- **WHEN** Files renders
- **THEN** no collapse button shows and Nextcloud's own navigation toggle works as before
