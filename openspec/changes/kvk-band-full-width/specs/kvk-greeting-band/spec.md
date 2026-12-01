## MODIFIED Requirements

### Requirement: The greeting band spans the window

On a page with a greeting with figures, the kvk set SHALL draw the band as the widget's own box, as wide as the window,
starting under the header bar, with a 1px bottom line in the subtle border colour and no shadow, while the greeting and
figures stay on the board's 1216px column.

#### Scenario: Band at 1440

- **GIVEN** the kvk set and the registratie start page at a 1440px window
- **WHEN** the page renders
- **THEN** the band's box is 1440px wide with only a 1px bottom border, and the greeting starts at x 112
