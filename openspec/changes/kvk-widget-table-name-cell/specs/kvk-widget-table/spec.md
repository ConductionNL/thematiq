## ADDED Requirements

### Requirement: The name cell of a headed widget table reads at 500

In the kvk set, the first body cell of a widget table with a visible head SHALL render its text at weight 500, except
its muted second line.

#### Scenario: Termijnen in gevaar

- **GIVEN** the kvk set and a widget table with a visible head whose first column is the case title over its number
- **WHEN** it renders
- **THEN** the title reads at 500 and the number keeps the muted second-line weight

#### Scenario: A list card is untouched

- **GIVEN** a widget table whose head is hidden (`hideHeader`)
- **WHEN** it renders
- **THEN** its first cell keeps its own weight
