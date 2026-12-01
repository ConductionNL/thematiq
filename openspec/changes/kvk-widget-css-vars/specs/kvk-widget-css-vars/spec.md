# kvk-widget-css-vars Delta

## ADDED Requirements

### Requirement: One kvk widget can differ from the set's widget card

The kvk set's widget card SHALL take its top line width and colour, its
hairline colour, its corner radius and its title size from
`--cn-widget-accent-width`, `--cn-widget-accent-color`,
`--cn-widget-border-color`, `--cn-widget-radius` and `--cn-widget-title-size`
when the widget sets them, and SHALL draw 4px highlight, `--color-border`,
0, and 20px when it does not.

#### Scenario: The deadline table draws a red line

- **GIVEN** a widget with `--cn-widget-accent-color: var(--color-error)` under the kvk set
- **WHEN** the page renders
- **THEN** its top line is 4px in `--color-error` and every other widget keeps the orange line

#### Scenario: Unset, nothing changes

- **GIVEN** a widget that sets none of the properties
- **WHEN** the page renders
- **THEN** it is drawn square with a 4px highlight line and a 20px title, as before
