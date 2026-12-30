# kvk-ground-widgets Specification

## Purpose

TBD - created by archiving change kvk-ground-widgets. Update Purpose after archive.

## Requirements

### Requirement: The kvk set heads a widget on the page ground flush with the column

With the kvk token set active, a borderless widget's header SHALL have no inline or top padding and 14px below it, and
announcement cards SHALL close on the set's highlight border colour.

#### Scenario: News on the ground
@e2e exclude covered by tests/vitest/kvkGroundWidgets.spec.js::starts the title of a borderless widget at the column edge and tests/vitest/kvkGroundWidgets.spec.js::closes each announcement card on the set highlight border colour (vitest, seen failing with the header padding changed)
- **GIVEN** the kvk set and a launchpad announcements widget with `styleConfig.surface` "ground" and `display` "cards"
- **WHEN** the start page renders
- **THEN** the title "Nieuws van KVK" starts at the column edge
- **AND** each news card has a 4px orange bottom line
