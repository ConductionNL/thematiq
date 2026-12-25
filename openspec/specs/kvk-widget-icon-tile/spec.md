# kvk-widget-icon-tile Specification

## Purpose

TBD - created by archiving change kvk-widget-icon-tile. Update Purpose after archive.

## Requirements

### Requirement: The kvk set draws a card's title icon on a tile

While the kvk token set is active, a widget card's left title icon SHALL sit on a 32px tile in the subtle accent fill
with 4px corners, the glyph in the heading colour, 10px before the title. No other set SHALL change.

#### Scenario: The agenda card on the KCC dashboard
@e2e exclude covered by tests/vitest/kvkWidgetTableCard.spec.js::puts a title icon on a 32px light petrol tile left of the title, the glyph in petrol (vitest)

- **GIVEN** the kvk token set is active and the card "Agenda" carries the title icon `Calendar`
- **WHEN** the card renders
- **THEN** the calendar glyph sits on a 32px light petrol tile left of "Agenda"
