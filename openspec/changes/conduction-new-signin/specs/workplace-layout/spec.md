## ADDED Requirements

### Requirement: The conduction-new sign-in is a cobalt panel beside a white form
Under conduction-new the login page MUST show a cobalt brand panel over 7/12 of the width, carrying the hex mesh in cobalt-600 outlines (no gradient, no rgba) and the white Conduction wordmark, and the form over the remaining 5/12 on white without a card. The page MUST stay light under a dark user theme. Under 720px the layout MUST be one column with the panel above the form.

#### Scenario: Staff login at 1440px
- GIVEN the conduction-new set
- WHEN the login page opens at 1440px
- THEN the panel MUST fill the left 7/12 in cobalt with the mesh and the white wordmark, and the form MUST sit in the right 5/12 on white

### Requirement: The sign-in error is a rail, not a card
A failed login MUST show a red-50 banner with red-700 text and a straight 3px red-700 rail on its inline-start side, and the invalid field MUST have a 2px red-700 edge.

#### Scenario: Wrong password
- GIVEN the login page
- WHEN the password is wrong
- THEN the banner and the 2px field edge MUST show
