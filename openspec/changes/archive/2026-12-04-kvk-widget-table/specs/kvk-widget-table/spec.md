## ADDED Requirements

### Requirement: The kvk set draws a table in a widget as the boards do

While the kvk token set is active, a CnDataTable inside a widget card SHALL draw its head cells on the main
background in 13px 500 text in the set's subtle text colour with a 1px subtle border below, and its body cells at
15px with a 1px rule in the set's subtle background colour. No other set SHALL change.

#### Scenario: The team lead's deadlines table

- **GIVEN** the kvk token set is active
- **WHEN** "Termijnen in gevaar" renders on "Mijn team"
- **THEN** its head row is white with 13px muted labels
- **AND** its body cells are 15px

#### Scenario: Zuiddrecht keeps its tables

- **GIVEN** the zuiddrecht token set is active
- **WHEN** a widget table renders
- **THEN** its head keeps the library's background

### Requirement: A table card runs its table to the card's sides

While the kvk token set is active, the body of a widget card whose table shows a head SHALL add no inline padding, so
the table's first column starts at its cells' 14px padding from the card edge. A table with a hidden head keeps the
list inset.

#### Scenario: Termijnen in gevaar

- **GIVEN** the kvk token set is active
- **WHEN** "Termijnen in gevaar" renders
- **THEN** its first column's text starts 15px from the card's outer edge
