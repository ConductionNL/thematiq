## ADDED Requirements

### Requirement: Launchpad Headings Are Light And Blue
With the `baarn` set the launchpad page title, section headings and card titles MUST be drawn at
weight 300 in the set's primary blue, card titles on a 24px line, and launchpad cards MUST be
square. No other set MAY change.

#### Scenario: A card title
@e2e exclude Unit: vitest tests/vitest/baarnTokenSet.spec.js (sets card titles light in the blue on the boards' 24px line)
- GIVEN the `baarn` set
- WHEN a launchpad page shows a card
- THEN its title MUST be weight 300 in `--nldesign-color-primary`, at least 4.5:1 on the card

#### Scenario: The page title and section headings
@e2e exclude Unit: vitest tests/vitest/baarnTokenSet.spec.js (sets the page title and the section headings light in the blue)
- GIVEN the `baarn` set
- WHEN a launchpad page loads
- THEN its title and section headings MUST be weight 300 in `--nldesign-color-primary`

### Requirement: Baarn Tiles Take The Baarn Palette
With the `baarn` set the eight launchpad tile colours (`--sc-primary`, `--sc-primary-deep`,
`--sc-accent`, `--sc-accent-deep`, `--sc-work-ink`, `--sc-work-text`, `--sc-work-muted`,
`--sc-work-field`) MUST resolve to baarn.nl's blue, deep blue, gold, gold ink, ink, slate,
muted grey and field grey. No other set MAY change.

#### Scenario: A tile in the accent colour
@e2e exclude Unit: vitest tests/vitest/baarnTokenSet.spec.js (names the eight tile colours in the Baarn palette)
- GIVEN the `baarn` set
- WHEN a launchpad tile stores the colour `accent`
- THEN it MUST draw in `--baarn-color-gold`, not the unthemed red
