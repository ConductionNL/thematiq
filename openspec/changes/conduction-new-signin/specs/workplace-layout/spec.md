## ADDED Requirements

### Requirement: The conduction-new sign-in is a cobalt panel beside a white form
Under conduction-new the login page MUST show a cobalt brand panel over 7/12 of the width, carrying the hex mesh in cobalt-600 outlines (no gradient, no rgba) and the white Conduction wordmark, and the form over the remaining 5/12 on white without a card. The page MUST stay light under a dark user theme. Under 720px the layout MUST be one column with the panel above the form.

#### Scenario: Staff login at 1440px
@e2e exclude covered by tests/vitest/conductionNewSignIn.spec.js::splits 7/12 and 5/12, tests/vitest/conductionNewSignIn.spec.js::paints the panel cobalt with the mesh and no gradient and tests/vitest/conductionNewSignIn.spec.js::ships the mesh with cobalt-600 outlines and the white wordmark (vitest)
- GIVEN the conduction-new set
- WHEN the login page opens at 1440px
- THEN the panel MUST fill the left 7/12 in cobalt with the mesh and the white wordmark, and the form MUST sit in the right 5/12 on white

### Requirement: The sign-in error is a rail, not a card
A failed login MUST show a red-50 banner with red-700 text and a straight 3px red-700 rail on its inline-start side, and the invalid field MUST have a 2px red-700 edge.

#### Scenario: Wrong password
@e2e exclude covered by tests/vitest/conductionNewSignIn.spec.js::draws the error banner with a straight 3px red-700 rail and tests/vitest/conductionNewSignIn.spec.js::draws the invalid field with a 2px red-700 edge (vitest)
- GIVEN the login page
- WHEN the password is wrong
- THEN the banner and the 2px field edge MUST show

### Requirement: The form column is white and the device login is a secondary button
Under conduction-new the page behind the form MUST be white, not Nextcloud's default blue, and the brand copy in the panel MUST sit flush left. The "Log in with a device" action MUST be the board's secondary button: 48px high, a 1px cobalt-300 edge, a 6px radius, its words in 16px semibold without underline.

#### Scenario: Device login on the staff sign-in
@e2e exclude covered by tests/vitest/conductionNewSignIn.spec.js::draws the form column white and the brand copy flush left and tests/vitest/conductionNewSignIn.spec.js::draws the device login as the board's 48px secondary button (vitest)
- GIVEN the conduction-new set and a login page with device login offered
- WHEN the login page opens at 1440px
- THEN the column right of the panel MUST be white and the device action MUST be a 48px secondary button

### Requirement: The password toggle is a text button
Under conduction-new the password field's reveal toggle MUST read "Toon wachtwoord" (English "Show password") instead of Nextcloud's eye icon, and "Verberg wachtwoord" ("Hide password") while the password is shown.

#### Scenario: Password toggle on the staff sign-in
@e2e exclude covered by tests/vitest/conductionNewSignIn.spec.js::draws the password toggle as the board text button, in nl and en (vitest)
- GIVEN the conduction-new set and the login page in Dutch
- WHEN the password field is shown
- THEN its toggle MUST read Toon wachtwoord, and Verberg wachtwoord once the password is revealed
