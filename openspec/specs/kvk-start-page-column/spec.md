# kvk-start-page-column Specification

## Purpose

TBD - created by archiving change kvk-start-page-column. Update Purpose after archive.

## Requirements

### Requirement: The kvk set centres a launchpad start page in the boards' column

While the kvk token set is active, a launchpad dashboard SHALL lie in a centred column of at most 1280px whose cards
start 32px inside it, with 20px between two cards, and the greeting of a header widget SHALL be in the set's heading
face and heading colour at 40px. No other set SHALL change.

#### Scenario: A registratiemedewerker's start page at 1440px
@e2e exclude covered by tests/vitest/kvkStartPageColumn.spec.js::puts the first card at x 112 and ends the last at x 1328 in a 1440px window, two cards 20px apart, under a 40px heading-coloured greeting (vitest)

- **GIVEN** the kvk token set is active and the window is 1440px wide
- **WHEN** the registratie start page renders
- **THEN** its first card starts at x 112 and its last card ends at x 1328
- **AND** two cards beside each other are 20px apart
- **AND** the greeting title is 40px in the heading colour

#### Scenario: Zuiddrecht keeps its start page
@e2e exclude covered by tests/vitest/kvkStartPageColumn.spec.js::leaves the zuiddrecht start page on launchpad's full-width grid with its own margins (vitest)

- **GIVEN** the zuiddrecht token set is active
- **WHEN** a launchpad start page renders
- **THEN** its grid runs the full content width with its own margins
