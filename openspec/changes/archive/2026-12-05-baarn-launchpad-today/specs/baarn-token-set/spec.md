## ADDED Requirements

### Requirement: The Today Page Follows The LpToday Board
With the `baarn` set the launchpad welcome banner MUST be one flat panel in `--baarn-color-blue-deep`
without a background image, and the attention widget heading MUST be weight 300 in
`--nldesign-color-primary`. No other set MAY change.

#### Scenario: The welcome banner
@e2e exclude Unit: vitest tests/vitest/baarnTokenSet.spec.js (draws the welcome banner flat in the deep blue, without the skyline)
- GIVEN the `baarn` set
- WHEN the Today page shows its welcome banner
- THEN the banner MUST be flat in the deep blue, white text at least 4.5:1

#### Scenario: The attention heading
@e2e exclude Unit: vitest tests/vitest/baarnTokenSet.spec.js (sets the attention heading light in the blue like a card title)
- GIVEN the `baarn` set
- WHEN the attention widget shows its own heading
- THEN the heading MUST be weight 300 in `--nldesign-color-primary`

#### Scenario: The arms beside the title and the announcement card
@e2e exclude Unit: vitest tests/vitest/baarnTokenSet.spec.js
- GIVEN the baarn set is active and the administrator uploaded the arms as the header logo
- WHEN Pieter opens Today
- THEN the arms stand 52px high left of "Today" (`--nldesign-emblem-url` is the uploaded header logo)
- AND "More" is at weight 400, the banner square on all four corners
- AND the announcement card's title is light blue at weight 300
