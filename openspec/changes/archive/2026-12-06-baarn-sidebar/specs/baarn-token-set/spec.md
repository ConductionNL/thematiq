## ADDED Requirements

### Requirement: The App Navigation Follows The DqSidebar Board
With the `baarn` set the app navigation MUST draw a column 14px in from its sides with a 1px rule
on its end, a square 42px create button at regular weight, square 34px entries in 14px medium,
captions 10px into the column in the muted grey, and square counts in the gold with ink figures.
The selected entry's label MUST be the deep gold of the arms in the light scheme. No other set MAY
change.

#### Scenario: The column and its entries
@e2e exclude Unit: vitest tests/vitest/baarnTokenSet.spec.js (draws the column 14px in with a rule on its end, so entries are 235px)
- GIVEN the `baarn` set
- WHEN an app with the library's navigation loads
- THEN the entries MUST be 235px wide, 34px high and square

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

### Requirement: The Apps Menu Is Square
With the `baarn` set the apps menu MUST draw its panel, tiles, app icons and Create chips without
rounded corners, its "Apps" title light (300) in the primary blue, and open with its edge at the
apps button. No other set MAY change.

#### Scenario: The square menu
@e2e exclude Unit: vitest tests/vitest/baarnTokenSet.spec.js (squares the panel, the tiles, the app icons and the Create chips)
- GIVEN the `baarn` set
- WHEN the apps menu opens
- THEN the panel, the tiles, the app icons and the Create chips MUST have a 0 radius

#### Scenario: The title and the place
@e2e exclude Unit: vitest tests/vitest/baarnTokenSet.spec.js (opens the panel at the apps button and titles it as a light blue heading)
- GIVEN the `baarn` set
- WHEN the apps menu opens
- THEN its title MUST be weight 300 in `--nldesign-color-primary` and the panel MUST be shifted 34px to the left of Nextcloud's place

### Requirement: Navigation Rows Hold The Board's Height
With the `baarn` set every navigation row MUST measure the shell canon's 34px (footer rows 40px
in 15px) in 14px medium (decision 5 Dec 2026 11:10Z, board DqSidebar redrawn in design-system#1378),
whatever height the component library gives a row, and group captions MUST use the board's grey.
No other set MAY change.

#### Scenario: The row height wins over the library's
@e2e exclude Unit: vitest tests/vitest/baarnTokenSet.spec.js (holds every row at the shell canon's 34px with :root strength)
- GIVEN the `baarn` set and a library that draws a row 34px high
- WHEN the navigation draws its rows
- THEN a row MUST be 34px high, a footer row 40px, and a row's label weight 500

#### Scenario: The caption grey
@e2e exclude Unit: vitest tests/vitest/baarnTokenSet.spec.js (captions in the board's grey, AA on white, and in the muted text in the dark)
- GIVEN the `baarn` set in the light scheme
- WHEN a group caption is drawn
- THEN it MUST be #6F6F6F, at least 4.5:1 on white, and the muted text in the dark
