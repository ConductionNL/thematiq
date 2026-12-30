# kvk-widget-content-inset Specification

## Purpose

TBD - created by archiving change kvk-widget-content-inset. Update Purpose after archive.

## Requirements

### Requirement: The kvk set insets a widget body as its boards

While the kvk token set is active, the body of a padded widget card SHALL put its text 22px in from the card's sides
and end 8px above the card's foot. Unpadded bodies (chromeless, borderless, flush, tables) and other sets SHALL not
change.

#### Scenario: The agenda card
@e2e exclude covered by tests/vitest/kvkWidgetContentInset.spec.js::pads 20px in from the sides, so list text starts 22px inside the card (vitest)

@e2e exclude covered in part by tests/vitest/kvkWidgetContentInset.spec.js::pads 20px in from the sides, so list text starts 22px inside the card (vitest: the kvk override pads the widget body 20px, so list text starts 22px in). Not asserted: the rendered text position of the Agenda card, which needs a browser.

- **GIVEN** the kvk token set is active
- **WHEN** the card "Agenda" renders its items
- **THEN** the item text starts 22px inside the card's left border
