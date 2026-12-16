# Login hex wave

## ADDED Requirements

### Requirement: A token set may draw the hex wave behind its login page

A token set's `login` block MAY carry a `hex_wave` block (`origin_x`, `origin_y`, an optional narrow pair `origin_x_narrow` and `origin_y_narrow` for windows under 720px, `cell`, `emblem`, `enabled`). When it does, and the hex wave bundle is built, the login page SHALL draw nextcloud-vue's hex grid with a heartbeat over the whole page, behind all of its content, starting from the configured origin cell, with the configured emblem in that cell. Invalid values SHALL be left out one by one; the emblem MUST be an SVG path under the app's `img/` directory.

#### Scenario: A set with a hex wave
- GIVEN the active set's login block has `hex_wave: {origin_x: "20%", emblem: "img/logos/conduction-new-emblem-white.svg"}`
- WHEN the login page renders with the light workplace
- THEN the initial state `thematiq/login-copy` carries `hexWave`
- AND `js/vendor/loginHexWave.js` is loaded
- AND the grid is drawn behind the page, hidden from assistive technology

#### Scenario: No bundle
- GIVEN the set has a `hex_wave` block but the bundle is not built
- THEN `hexWave` is left out of the copy and no script is loaded

#### Scenario: The administrator switches it off
- GIVEN the administrator's login override carries `hex_wave: {enabled: false}`
- THEN the page draws no hex wave, whatever the set says

#### Scenario: A path outside img/
- GIVEN a `hex_wave.emblem` of `../../config/config.php`
- THEN the emblem is left out
