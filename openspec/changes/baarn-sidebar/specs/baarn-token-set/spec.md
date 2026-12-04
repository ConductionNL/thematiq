## ADDED Requirements

### Requirement: The App Navigation Follows The DqSidebar Board
With the `baarn` set the app navigation MUST draw a column 14px in from its sides with a 1px rule
on its end, a square 42px create button at regular weight, square 42px entries in 15px medium,
captions 10px into the column in the muted grey, and square counts in the gold with ink figures.
The selected entry's label MUST be the deep gold of the arms in the light scheme. No other set MAY
change.

#### Scenario: The column and its entries
@e2e exclude Unit: vitest tests/vitest/baarnTokenSet.spec.js (draws the column 14px in with a rule on its end, so entries are 235px)
- GIVEN the `baarn` set
- WHEN an app with the library's navigation loads
- THEN the entries MUST be 235px wide, 42px high and square

#### Scenario: The selected entry
@e2e exclude Unit: vitest tests/vitest/baarnTokenSet.spec.js (labels the entry you are on in the deep gold, readable on the gold wash)
- GIVEN the `baarn` set in the light scheme
- WHEN the navigation shows the entry you are on
- THEN its label and icon MUST be `--baarn-color-gold-ink` on the gold wash, at least 4.5:1

#### Scenario: The counts
@e2e exclude Unit: vitest tests/vitest/baarnTokenSet.spec.js (counts in the gold with ink figures, AA)
- GIVEN the `baarn` set and an entry with a count
- WHEN the navigation draws it
- THEN the count MUST be a 22px square of the gold with ink figures, at least 4.5:1
