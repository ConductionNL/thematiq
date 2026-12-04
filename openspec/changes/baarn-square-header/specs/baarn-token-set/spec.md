## ADDED Requirements

### Requirement: The Top Bar Is Square
With the `baarn` set the workplace bar MUST draw the search field, the icon buttons, the person's
initials and the bell's unread mark without rounded corners, and the unread mark MUST be the gold
of the arms. No other set MAY change.

#### Scenario: The bar's controls are square
@e2e exclude Unit: vitest tests/vitest/baarnTokenSet.spec.js (squares the search field, the icon buttons and the initials)
- GIVEN the `baarn` set with the workplace header
- WHEN a page with the top bar loads
- THEN the search field, the bell, the contacts button, the create button and the initials MUST have a 0 radius

#### Scenario: The unread mark is gold
@e2e exclude Unit: vitest tests/vitest/baarnTokenSet.spec.js (marks unread notifications with a square of the arms' gold)
- GIVEN the `baarn` set and an unread notification
- WHEN the bar draws the bell
- THEN its unread mark MUST be a square in `--baarn-color-gold`
