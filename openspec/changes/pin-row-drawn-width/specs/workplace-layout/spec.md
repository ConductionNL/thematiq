## ADDED Requirements

### Requirement: A pinned app that fits stays in the bar

The pin row MUST be at least as wide as the drawn widths of its pins and the gaps between them, fractions of a pixel
included, so that a pin is folded only when the bar has no room for it.

#### Scenario: Pins with fractional widths
@e2e exclude Static file check: tests/vitest/appMenuPins.spec.js; the live check is the header pixel diff of board frankendesk-Header
- GIVEN the workplace header style, a 1440px window and four pinned apps whose names draw fractional widths, the current one bold
- WHEN the bar renders and has room for all four
- THEN every pin MUST be shown, none MUST be hidden or inert
