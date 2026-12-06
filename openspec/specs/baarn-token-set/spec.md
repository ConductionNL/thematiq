# baarn-token-set Specification

## Purpose
The Gemeente Baarn token set: the house style baarn.nl wears (one blue, the gold of the arms, square corners, Calibri), shipped as a restricted set with layout defaults and AA text pairs in light and dark.

## Requirements

### Requirement: The Set Declares The Baarn Palette
`css/tokens/baarn.css` MUST be one flat `:root` block on the `--nldesign-*` vocabulary. The
interactive colour MUST be blue #1A7ABF with hover #156299, links MUST be #176BA8, and gold
#E0AD10 MUST be the accent and the selected navigation entry with an #333333 label.
`token-sets.json` MUST name the set `Gemeente Baarn` on the `nldesign` design system with primary
colour #1A7ABF and background colour #F4F4F4, and MUST ship no logo.

#### Scenario: The manifest matches the file
@e2e exclude Static file check: tests/vitest/baarnTokenSet.spec.js reads token-sets.json and the token file
- GIVEN the shipped `baarn` entry and `css/tokens/baarn.css`
- WHEN the primary and the workspace colour are compared
- THEN the manifest's primary MUST equal `--nldesign-color-primary`
- AND its background MUST equal the content surface token

### Requirement: Baarn Is Square
Every radius token of the set MUST be `0px`, except `--nldesign-border-radius-pill`, which MUST
stay `100px`. No dark scope MUST redeclare a radius.

#### Scenario: Controls, cards and containers are square
@e2e exclude Static file check: tests/vitest/baarnTokenSet.spec.js
- GIVEN `css/tokens/baarn.css`
- WHEN the radius tokens are read
- THEN `--nldesign-border-radius`, `-small`, `-large`, `-rounded` and the website radii MUST be `0px`

### Requirement: Every Text Pair Reaches AA
Every text and background pair the set names MUST reach 4.5:1 in light and in both dark scopes,
including the selected navigation label on Nextcloud 34's wash and on the solid fill of 32 and
33. A control border MUST reach 3:1 against a card.

#### Scenario: Light and dark pairs
@e2e exclude Static file check: tests/vitest/baarnTokenSet.spec.js computes each pair from the files
- GIVEN the light file, and the generated dark file with the overrides on top
- WHEN each named pair is measured
- THEN no pair MUST fall below its minimum

### Requirement: The Set Carries Layout Defaults
The entry's `layout` block MUST turn on the light workplace, the brand stripe and the soft
selected entry. An administrator's stored choice MUST win.

#### Scenario: Baarn resolves its layout
@e2e exclude Pure service logic: PHPUnit tests/Unit/Service/LayoutOptionsServiceTest.php
- GIVEN nothing stored
- WHEN the layout for `baarn` is resolved
- THEN it MUST be `light` with the stripe on the header and the login and the soft entry

### Requirement: The Set Is Restricted
The set MUST declare a restricted licence held by Gemeente Baarn, and MUST be refused until an
administrator confirms it.

#### Scenario: The licence gate lists Baarn
@e2e exclude Static file check: PHPUnit tests/Unit/ShippedSetLicencesTest.php
- GIVEN the shipped token sets
- WHEN the restricted sets are listed
- THEN the list MUST include `baarn`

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

### Requirement: Baarn draws the birthday day chips square in the board's colours
The baarn set MUST draw a launchpad people list's birthday day chips square, today's in the light blue with the deep blue text and the others in the light grey with the ink; no other set may change them.

#### Scenario: Birthdays on LpToday
- GIVEN the baarn set and the Birthdays card with birthdayDay
- THEN Sanne's "Today" chip is square, light blue with deep blue text
- AND Kees's "Tomorrow" chip is square, light grey with ink text

### Requirement: Baarn draws neutral people initials in the light grey with the ink
The baarn set MUST define `--cn-people-initials-neutral-bg` as the light grey and `--cn-people-initials-neutral-fg`
as the ink on the launchpad app, and MUST NOT override the initials colours of a people widget that does not read them.

#### Scenario: An opted-in placement turns grey
- GIVEN the baarn set and a people placement whose initials read `var(--cn-people-initials-neutral-bg, var(--color-background-dark))`
- WHEN the list is drawn
- THEN its initials are #F0F1F3 with the ink

#### Scenario: A placement with its own colours keeps them
- GIVEN the baarn set and the LpDepartment "Colleagues" placement
- WHEN the list is drawn
- THEN its initials keep the placement's light blue with the blue

### Requirement: Baarn draws the neutral status tag in the light grey
The baarn set MUST fill a non-solid `default` status badge in a launchpad status list in the light grey (#F0F1F3) with
the ink; no other set and no other app may change.

#### Scenario: A new work package on LpToday
- GIVEN the baarn set and a work packages placement that maps "New" to `default`
- THEN the "New" badge is filled #F0F1F3 with ink text

### Requirement: Baarn draws the weather card's condition icon in the board's amber
The baarn set MUST colour launchpad's weather condition icon #E0A030 through `--lp-weather-icon-color`; it MUST NOT change the set's warning colour, and no other set may change the icon.

#### Scenario: Weather on LpToday
- GIVEN the baarn set and the weather placement with `layout: row`
- THEN the condition icon is drawn in #E0A030
- AND baarn's `--color-warning` stays #7A4F00
