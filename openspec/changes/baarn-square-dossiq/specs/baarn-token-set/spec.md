## ADDED Requirements

### Requirement: Dossiq Is Square
With the `baarn` set Dossiq's content, sidebar, dialogs and popovers MUST draw every corner square,
except circles and pills (avatars, chips, pills, badges, counters, dots, radios, loaders), as the
baarn boards' `shape: "square"`. No other set and no other app MAY change.

#### Scenario: The case page is square
@e2e exclude Unit: vitest tests/vitest/baarnTokenSet.spec.js (squares every corner in Dossiq's content, sidebar and dialogs)
- GIVEN the `baarn` set
- WHEN Dossiq shows a case page or opens a dialog
- THEN its buttons, cards, stage bars and dialog options MUST have a 0 radius

#### Scenario: The round marks stay round
@e2e exclude Unit: vitest tests/vitest/baarnTokenSet.spec.js (keeps the round marks round: avatars, chips, pills, badges, radios, loaders)
- GIVEN the `baarn` set
- WHEN Dossiq draws an avatar, a chip or a radio
- THEN it MUST keep its own radius
