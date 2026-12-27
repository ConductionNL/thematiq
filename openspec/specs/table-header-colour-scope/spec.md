# table-header-colour-scope Specification

## Purpose
The table header colour token is a paint on `th` (`color: var(--nldesign-component-table-header-color, inherit)`), no longer a table-wide redirect of the muted colour. Created by change `table-header-colour-scope` (archived 2026-10-30 under `openspec/changes/archive/`). Requirements: The table header colour paints header cells only.

## Requirements

### Requirement: The table header colour paints header cells only

The table header colour token SHALL colour a table's header cells and SHALL NOT redirect the muted text colour of the
table's other cells.

#### Scenario: A muted line in a table cell
@e2e exclude covered in part by tests/vitest/tableHeaderColourScope.spec.js::is read by rules for `th` and by nothing else and ::is read as a text colour and never handed to the muted colour of other cells (vitest: the layer's rules that read the header colour token are for `th` cells only, as a text colour, and none feeds the muted text colour); the rendered table with a muted body cell has no test

- **GIVEN** a token set whose table header colour is the body ink
- **THEN** a table's header labels are drawn in the body ink
- **AND** a muted line inside a body cell keeps the set's muted colour
