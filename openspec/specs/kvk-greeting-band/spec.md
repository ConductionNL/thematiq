# kvk-greeting-band Specification

## Purpose

TBD - created by archiving change kvk-band-cell-end-trim. Update Purpose after archive.

## Requirements

### Requirement: The kvk band starts at the header bar and can end before its cell

The kvk set's greeting band SHALL rise 11px above its grid item and SHALL end `--lp-cell-end-trim` (0 when unset)
before the grid item's end.

#### Scenario: A title with a trim
@e2e exclude covered by tests/vitest/kvkBandCellEndTrim.spec.js::rises 11px and ends the trim before the cell (vitest)
- **GIVEN** the kvk set and a title with figures whose grid item carries `--lp-cell-end-trim: 19.4px` over four rows
- **WHEN** the page renders
- **THEN** the band is 272 + 11 - 19.4 = 263.6px high

#### Scenario: Another set
@e2e exclude covered by tests/vitest/kvkBandCellEndTrim.spec.js::leaves the other sets alone (vitest)
- **GIVEN** the zuiddrecht or frankendesk set
- **WHEN** the page renders
- **THEN** nothing reads `--lp-cell-end-trim`

### Requirement: The kvk set draws a greeting with figures on a full-width band

While the kvk token set is active, a launchpad grid item holding a header widget with figures SHALL lie on a band in
the set's subtle accent background spanning the window, closed by a 1px line in the subtle border colour, and the
header's date line SHALL be 15px in the heading colour. No other set SHALL change.

#### Scenario: A registratiemedewerker's start page at 1440px
@e2e exclude covered by tests/vitest/kvkGreetingAndGround.spec.js::paints the band from window side to window side in the subtle accent, closed by a 1px subtle border line, with a 15px heading-coloured date (vitest)

- **GIVEN** the kvk token set is active and the window is 1440px wide
- **WHEN** the registratie start page renders
- **THEN** the greeting band runs from x 0 to 1440 in #e6f2f5 with a 1px #d9d9d9 line under it
- **AND** the date line is 15px in the heading colour

#### Scenario: Zuiddrecht keeps its start page
@e2e exclude covered by tests/vitest/kvkGreetingAndGround.spec.js::leaves the zuiddrecht start page its greeting card: no band, and no other set reads the kvk band (vitest)

- **GIVEN** the zuiddrecht token set is active
- **WHEN** a launchpad start page with a greeting and figures renders
- **THEN** the greeting keeps its card

### Requirement: The greeting band spans the window

On a page with a greeting with figures, the kvk set SHALL draw the band as the widget's own box, as wide as the window,
starting under the header bar, with a 1px bottom line in the subtle border colour and no shadow, while the greeting and
figures stay on the board's 1216px column.

#### Scenario: Band at 1440
@e2e exclude covered in part by tests/vitest/kvkGreetingAndGround.spec.js::paints the band from window side to window side in the subtle accent, closed by a 1px subtle border line, with a 15px heading-coloured date (vitest): the band is bled out to the window's sides, with only a 1px bottom border in the subtle colour and no shadow; the 1440px width and the greeting starting at x 112 need the rendered registratie start page

- **GIVEN** the kvk set and the registratie start page at a 1440px window
- **WHEN** the page renders
- **THEN** the band's box is 1440px wide with only a 1px bottom border, and the greeting starts at x 112
