## ADDED Requirements

### Requirement: The conduction-new sign-in is a cobalt panel beside a white form
Under conduction-new the login page MUST show a cobalt brand panel over 7/12 of the width, carrying the hex mesh in cobalt-600 outlines (no gradient, no rgba) and the white Conduction wordmark, and the form over the remaining 5/12 on white without a card. The page MUST stay light under a dark user theme. Under 720px the layout MUST be one column with the panel above the form.

#### Scenario: Staff login at 1440px
@e2e exclude covered by tests/vitest/conductionNewSignIn.spec.js::splits 7/12 and 5/12, tests/vitest/conductionNewSignIn.spec.js::paints the panel cobalt with the mesh and no gradient and tests/vitest/conductionNewSignIn.spec.js::ships the mesh with cobalt-600 outlines and the white wordmark (vitest)
- GIVEN the conduction-new set
- WHEN the login page opens at 1440px
- THEN the panel MUST fill the left 7/12 in cobalt with the mesh and the white wordmark, and the form MUST sit in the right 5/12 on white

### Requirement: The sign-in error is a rail, not a card
A failed login MUST show a red-50 banner with red-700 text and a straight 3px red-700 rail on its inline-start side, which stays square while the corners on the end side are rounded, also in a right-to-left language, and the invalid field MUST have a 2px red-700 edge.

#### Scenario: Wrong password
@e2e exclude covered by tests/vitest/conductionNewSignIn.spec.js::draws the error banner with a straight 3px red-700 rail and tests/vitest/conductionNewSignIn.spec.js::draws the invalid field with a 2px red-700 edge (vitest)
- GIVEN the login page
- WHEN the password is wrong
- THEN the banner and the 2px field edge MUST show

### Requirement: The form column is white and the device login is a secondary button
Under conduction-new the page behind the form MUST be white, not Nextcloud's default blue, and the brand copy in the panel MUST sit flush left. The "Log in with a device" action MUST be the board's secondary button: 48px high, a 1px cobalt-300 edge, a 6px radius, 20px of space each side, its words in 16px at weight 500 without underline.

#### Scenario: Device login on the staff sign-in
@e2e exclude covered by tests/vitest/conductionNewSignIn.spec.js::draws the form column white and the brand copy flush left and tests/vitest/conductionNewSignIn.spec.js::draws the device login as the board's 48px secondary button (vitest)
- GIVEN the conduction-new set and a login page with device login offered
- WHEN the login page opens at 1440px
- THEN the column right of the panel MUST be white and the device action MUST be a 48px secondary button

### Requirement: The password toggle carries the board's name
Under conduction-new the show/hide button of the password field MUST have the accessible name "Toon wachtwoord" (English "Show password") while the password is hidden and "Verberg wachtwoord" (English "Hide password") while it is shown, through the set's `password_toggle_label` and `password_toggle_hide_label`. The button keeps its eye icon, and the name MUST survive every toggle.

#### Scenario: Toggle the password on the staff sign-in
@e2e exclude covered by tests/vitest/loginCopy.spec.js::carries the board's words and keeps them after a toggle (vitest)
- GIVEN the conduction-new set in Dutch
- WHEN the login page opens and the toggle is pressed twice
- THEN the button is named "Toon wachtwoord", then "Verberg wachtwoord", then "Toon wachtwoord" again

### Requirement: The Inloggen button and the password toggle follow the board
Under conduction-new the sign-in button MUST have 20px of space each side and its words in 16px at weight 500, and the password field's show/hide button MUST be a 40px square inside the 48px field, as board conduction/SignIn draws them. The sign-in button MUST show a 20px arrow after its words, and the device login button (Inloggen met een apparaat) MUST show the board's 20px key before its words.

#### Scenario: Measuring the staff sign-in against the board
@e2e exclude covered by tests/vitest/conductionNewSignIn.spec.js::draws the Inloggen button with 20px sides and 16px words at 500, and a 40px password toggle and tests/vitest/conductionNewSignIn.spec.js::shows the arrow after the Inloggen words, 20px and tests/vitest/conductionNewSignIn.spec.js::draws the key before the device login words, 20px (vitest)
- GIVEN the conduction-new set in Dutch
- WHEN the login page at 1440px is measured against board conduction/SignIn
- THEN the Inloggen button, the device button and the password toggle report no padding, font or size flag
- AND the Inloggen button shows the arrow after its words and the device button shows the key before its words, both 20px

### Requirement: The phone sign-in carries the board's panel
Under conduction-new and below 720px the sign-in page MUST show a 176px cobalt band with the white wordmark, the eyebrow "Werkplek · Conduction" (English "Workplace · Conduction") and the headline "Welkom terug op je werkplek." (English "Welcome back to your workplace."), and the form MUST start directly under the band instead of being centred in the rest of the screen. The pitch and the app ring MUST stay hidden there, and an error page and the hex-wave sign-in keep their own layout.

#### Scenario: Staff login on a phone
@e2e exclude covered by tests/vitest/conductionNewSignIn.spec.js::draws the phone panel of the board: eyebrow and headline in a 176px band, the form under it (vitest)
- GIVEN the conduction-new set in Dutch
- WHEN the login page opens at 390px
- THEN the cobalt band shows the wordmark, "Werkplek · Conduction" and "Welkom terug op je werkplek.", and the form title follows right under it

### Requirement: A failed sign-in shows the board's banner
Under conduction-new a failed login MUST show, right under the form's headline, a banner with the role alert whose bold first line reads "Dat klopt niet." (English "That is not right.") followed by "Je gebruikersnaam of wachtwoord is onjuist. Probeer het opnieuw." (English "Your username or password is incorrect. Try again."). Nextcloud's own message under the password field MUST stay, and the banner MUST go again once Nextcloud clears the error. A set without this copy shows no banner.

#### Scenario: Wrong password on the staff sign-in
@e2e exclude covered by tests/vitest/loginErrorBanner.spec.js::draws the banner right under the headline, with its title and text and tests/vitest/loginErrorBanner.spec.js::appears when Nextcloud writes its error later and goes when it clears (vitest)
- GIVEN the conduction-new set in Dutch
- WHEN a user signs in with a wrong password
- THEN the banner "Dat klopt niet." shows under the headline, above the username field

### Requirement: The brand copy sits centred beside the app ring
Under conduction-new, at 720px and wider, the panel's headline and lead MUST sit in a 360px column at the panel's left edge, centred on the panel's height beside the app ring, as board conduction/SignIn draws them: the headline ends just under the middle and wraps over two lines, and the lead starts under it.

#### Scenario: Sign-in at 1440 by 900
@e2e exclude covered by tests/vitest/conductionNewSignIn.spec.js::centres the brand copy on the panel in a 360px column, left of the app ring (vitest)
- GIVEN the conduction-new set
- WHEN the login page opens at 1440 by 900 px
- THEN the headline "Welkom terug op je werkplek." MUST end near the middle of the panel in a 360px column, the lead MUST start under it, and neither MUST overlap the app ring

### Requirement: The brand copy opens with the board's eyebrow
Under conduction-new, at 720px and wider, the panel MUST show the eyebrow "Werkplek · Conduction" (English "Workplace · Conduction") 20px above the headline, in 12px IBM Plex Mono capitals in cobalt-100 after an orange pointy-top hex, as board conduction/SignIn draws it. The headline MUST be 44px and the lead 18px in cobalt-100. Error pages and the hex-wave sign-in MUST NOT get this eyebrow.

#### Scenario: Eyebrow at 1440 by 900
@e2e exclude covered by tests/vitest/conductionNewSignIn.spec.js::draws the eyebrow with the orange hex over the headline, and sizes the copy as the board (vitest)
- GIVEN the conduction-new set
- WHEN the login page opens at 1440 by 900 px in Dutch
- THEN "Werkplek · Conduction" MUST show above "Welkom terug op je werkplek." with the orange hex before it

### Requirement: The panel carries the board's trust line
Under conduction-new, in a window at least 720px wide and 700px high, the panel MUST show the trust line "Nextcloud · Open source, EUPL-1.2 · Gehost in Nederland" (English "Hosted in the Netherlands") 48px from its bottom, in 11px IBM Plex Mono capitals in cobalt-100, as board conduction/SignIn draws it. In a smaller window it MUST NOT show, so it never overlaps the lead. Error pages and the hex-wave sign-in MUST NOT get it from this rule.

#### Scenario: Trust line at 1440 by 900
@e2e exclude covered by tests/vitest/conductionNewSignIn.spec.js::draws the trust line at the foot of the panel when the window is tall enough (vitest)
- GIVEN the conduction-new set
- WHEN the login page opens at 1440 by 900 px in Dutch
- THEN "Nextcloud · Open source, EUPL-1.2 · Gehost in Nederland" MUST show at the foot of the panel

### Requirement: The panel's brand block is the emblem beside the wordmark
Under conduction-new, the sign-in panel MUST show the white Conduction emblem (35 by 40px) 12px before the white wordmark at 28px high in its top left corner, as board conduction/SignIn draws its brand block. Error pages and the hex-wave sign-in MUST keep their own logo.

#### Scenario: Brand block at 1440 by 900
@e2e exclude covered by tests/vitest/conductionNewSignIn.spec.js::sets the white emblem before the wordmark in the panel, as the board brand block (vitest)
- GIVEN the conduction-new set
- WHEN the login page opens at 1440 by 900 px
- THEN the panel's top left corner MUST show the white emblem followed by the white wordmark

### Requirement: The form column ends with the board's footer line
Under conduction-new, in a window at least 720px wide and 700px high, the footer line "Conduction · werkplek op Nextcloud" MUST sit 32px from the bottom of the form column, as wide as the form and aligned with it, under a straight cobalt-200 rule with 20px above the text, as board conduction/SignIn draws its footer. There the line MUST read cobalt-400 on the white column. In a shorter window it MUST stay under the form in the page flow, in the colour it has today.

#### Scenario: Footer at 1440 by 900
@e2e exclude covered by tests/vitest/conductionNewSignIn.spec.js::pins the footer line to the foot of the form column under a square cobalt-200 rule (vitest)
- GIVEN the conduction-new set
- WHEN the login page opens at 1440 by 900 px
- THEN "Conduction · werkplek op Nextcloud" MUST show at the foot of the form column under a straight rule, in cobalt-400
