## ADDED Requirements

### Requirement: The pin fold follows the size of every pin
The fold of the pinned apps in the workplace header MUST run again whenever the pin row or any pin
changes size, so a pin that fits after a late change (a web font, a title) MUST NOT stay folded.

#### Scenario: The web font loads after the first fold
- GIVEN five pinned apps drawn in the fallback font, the last one folded because the row was too narrow
- WHEN the web font loads and every pin narrows so all five fit
- THEN the fold MUST run again, write the row's new width and unfold the last pin
- AND the search field MUST take the room the row gave back

#### Scenario: A settled bar
- GIVEN a bar whose pins do not change size
- WHEN nothing changes
- THEN the fold MUST NOT change the row's width or any pin's folded state
