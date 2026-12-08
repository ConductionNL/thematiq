## ADDED Requirements

### Requirement: The kvk set draws a greeting with figures on a full-width band

While the kvk token set is active, a launchpad grid item holding a header widget with figures SHALL lie on a band in
the set's subtle accent background spanning the window, closed by a 1px line in the subtle border colour, and the
header's date line SHALL be 15px in the heading colour. No other set SHALL change.

#### Scenario: A registratiemedewerker's start page at 1440px

- **GIVEN** the kvk token set is active and the window is 1440px wide
- **WHEN** the registratie start page renders
- **THEN** the greeting band runs from x 0 to 1440 in #e6f2f5 with a 1px #d9d9d9 line under it
- **AND** the date line is 15px in the heading colour

#### Scenario: Zuiddrecht keeps its start page

- **GIVEN** the zuiddrecht token set is active
- **WHEN** a launchpad start page with a greeting and figures renders
- **THEN** the greeting keeps its card
