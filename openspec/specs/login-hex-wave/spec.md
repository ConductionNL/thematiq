# login-hex-wave Specification

## Purpose

A token set may draw the animated hex wave behind its login page, and place the lost password link beside the password label.

## Requirements

### Requirement: A token set may draw the hex wave behind its login page

A token set's `login` block MAY carry a `hex_wave` block (`origin_x`, `origin_y`, an optional narrow pair `origin_x_narrow` and `origin_y_narrow` for windows under 720px, `cell`, `emblem`, `enabled`). When it does, and the hex wave bundle is built, the login page SHALL draw nextcloud-vue's hex grid with a heartbeat over the whole page, behind all of its content, starting from the configured origin cell, with the configured emblem in that cell. Invalid values SHALL be left out one by one; the emblem MUST be an SVG path under the app's `img/` directory.

#### Scenario: A set with a hex wave
@e2e exclude covered by tests/Unit/Service/LoginCopyServiceTest.php::testSetHexWaveReachesTheCopy and tests/Unit/Service/ScriptSeamsEmitTest.php::testTheLoginLoadsItsHexWave (phpunit) and tests/vitest/loginHexWave.spec.js::drawHexWave draws one ground behind the page, with the stylesheet, and mounts the grid in it (vitest)
- GIVEN the active set's login block has `hex_wave: {origin_x: "20%", emblem: "img/logos/conduction-new-emblem-white.svg"}`
- WHEN the login page renders with the light workplace
- THEN the initial state `thematiq/login-copy` carries `hexWave`
- AND `js/vendor/loginHexWave.js` is loaded
- AND the grid is drawn behind the page, hidden from assistive technology

#### Scenario: No bundle
@e2e exclude covered by tests/Unit/Service/LoginCopyServiceTest.php::testAHexWaveWithoutItsBundleIsLeftOutAndLoadsNoScript (phpunit)
- GIVEN the set has a `hex_wave` block but the bundle is not built
- THEN `hexWave` is left out of the copy and no script is loaded

#### Scenario: The administrator switches it off
@e2e exclude covered by tests/Unit/Service/LoginCopyServiceTest.php::testAdministratorSwitchesTheHexWaveOff (phpunit)
- GIVEN the administrator's login override carries `hex_wave: {enabled: false}`
- THEN the page draws no hex wave, whatever the set says

#### Scenario: A path outside img/
@e2e exclude covered by tests/Unit/Service/LoginCopyServiceTest.php::testAnEmblemOutsideImgIsLeftOut (phpunit)
- GIVEN a `hex_wave.emblem` of `../../config/config.php`
- THEN the emblem is left out

### Requirement: A set may place the lost password link beside the password label

The login copy key `reset_place` MUST accept only `below` (Nextcloud's place, the default) and
`beside_password`. With `beside_password`, js/login-copy.js MUST draw a link on the password
label's row, in the words of Nextcloud's lost password button, that presses that button; the
stylesheet MUST hide the button below the form only while the link is drawn, so the reset form
stays Nextcloud's. `conduction-new` sets `beside_password`, as board conduction/SignInAnimated draws it.

#### Scenario: Beside the password label
@e2e exclude covered by tests/vitest/loginResetBeside.spec.js::the lost password link beside the password label draws a link in the password field, in the reset label, that presses the button and tests/vitest/loginResetBeside.spec.js::the lost password link beside the password label hides the button only while the link is drawn, and puts the link on the label row (vitest)
- GIVEN the set's login block carries `reset_place: beside_password`
- WHEN the login page renders
- THEN "Wachtwoord vergeten?" sits at the end of the password label's row
- AND the button below the form is hidden
- AND pressing the link opens Nextcloud's reset form

#### Scenario: Any other value
@e2e exclude covered by tests/Unit/Service/LoginCopyServiceTest.php::testResetPlaceLeavesOutAnyOtherValue (phpunit)
- GIVEN `reset_place: above`
- THEN `resetPlace` is left out of the copy and the button stays below the form
