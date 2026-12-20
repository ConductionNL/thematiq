# kvk-widget-table Specification

## Purpose

TBD - created by archiving change kvk-widget-table-name-cell. Update Purpose after archive.

## Requirements

### Requirement: The name cell of a headed widget table reads at 500

In the kvk set, the first body cell of a widget table with a visible head SHALL render its text at weight 500, except
its muted second line.

#### Scenario: Termijnen in gevaar
@e2e exclude covered by tests/vitest/kvkWidgetTableCard.spec.js::sets the case title of a headed table's first column at 500, the muted number under it excepted (vitest)

- **GIVEN** the kvk set and a widget table with a visible head whose first column is the case title over its number
- **WHEN** it renders
- **THEN** the title reads at 500 and the number keeps the muted second-line weight

#### Scenario: A list card is untouched
@e2e exclude covered by tests/vitest/kvkWidgetTable.spec.js::leaves a head hidden for a screen reader (hideHeader) unstyled (vitest)

- **GIVEN** a widget table whose head is hidden (`hideHeader`)
- **WHEN** it renders
- **THEN** its first cell keeps its own weight

### Requirement: The kvk set draws a table in a widget as the boards do

While the kvk token set is active, a CnDataTable inside a widget card SHALL draw its head cells on the main
background in 13px 500 text in the set's subtle text colour with a 1px subtle border below, and its body cells at
15px with a 1px rule in the set's subtle background colour. No other set SHALL change.

#### Scenario: The team lead's deadlines table
@e2e exclude covered by tests/vitest/kvkWidgetTable.spec.js::draws a white head in 13px 500 muted text and tests/vitest/kvkWidgetTable.spec.js::draws body cells at 15px with a ground-coloured rule (vitest)

- **GIVEN** the kvk token set is active
- **WHEN** "Termijnen in gevaar" renders on "Mijn team"
- **THEN** its head row is white with 13px muted labels
- **AND** its body cells are 15px

#### Scenario: Zuiddrecht keeps its tables
@e2e exclude covered by tests/vitest/kvkWidgetTable.spec.js::leaves the zuiddrecht overrides alone (vitest)

- **GIVEN** the zuiddrecht token set is active
- **WHEN** a widget table renders
- **THEN** its head keeps the library's background

### Requirement: A table card runs its table to the card's sides

While the kvk token set is active, the body of a widget card whose table shows a head SHALL add no inline padding, so
the table's first column starts at its cells' 14px padding from the card edge. A table with a hidden head keeps the
list inset.

#### Scenario: Termijnen in gevaar (table card runs its table to the card's sides)
@e2e exclude covered by tests/vitest/kvkWidgetTableCard.spec.js::runs a headed table to the card's sides, its head and first column text 14px in (vitest)

- **GIVEN** the kvk token set is active
- **WHEN** "Termijnen in gevaar" renders
- **THEN** its first column's text starts 15px from the card's outer edge
