# kvk-widget-table-cell-colour Specification

## Purpose

TBD - created by archiving change kvk-widget-table-cell-colour. Update Purpose after archive.

## Requirements

### Requirement: A kvk widget table writes its cells in the default text colour
In the kvk token set a table inside a widget card MUST draw its body cells in `--kvk-basis-color-default-color-default`.

#### Scenario: Termijnen in gevaar
- GIVEN the kvk set and the team lead start page
- WHEN the "Termijnen in gevaar" table renders
- THEN its body cells have the colour rgb(52, 52, 52)
