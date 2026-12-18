# Delta: apps-menu-settings

## ADDED Requirements

### Requirement: The icon library offers line icons
The external apps' icon library MUST offer `shield-line` and `person-line`, and the menu MUST draw an external app
with one of them as a line, not filled.

#### Scenario: Keycloak with the line shield
- GIVEN an external app with `icon: {library: "shield-line"}`
- WHEN the apps menu is drawn
- THEN its tile's glyph is the shield outline drawn as a line

#### Scenario: The filled icons stay filled
- GIVEN an external app with `icon: {library: "shield"}`
- WHEN the apps menu is drawn
- THEN its glyph is filled, as before
