## ADDED Requirements

### Requirement: La Frankendesk's case list trail, tabs row and filter selects follow board DqCases
With the `frankendesk` set active, on a board-look index page the header trail's crumbs MUST have no height, padding,
edge or underline of their own; a tabs-style quick-filter row's tablist MUST take the row (`flex: 1 1 auto`); with such a
row the row's bottom margin and the toolbar search row's top margin MUST be `0`; a filter select's input MUST be sized to
its content; and a tertiary header button in an NcActions trigger MUST be `16px` in at both sides.

#### Scenario: The head and toolbar of My cases
@e2e exclude Static file check: tests/vitest/frankendeskWorkplace.spec.js reads the sheet
- GIVEN `css/token-overrides/frankendesk.css`
- WHEN the case list rules are read
- THEN the trail crumb rule MUST set `min-height: 0`, `padding: 0` and `text-decoration: none` (each `!important`)
- AND `.cn-quick-filter-bar--tabs .cn-quick-filter-bar__tabs` MUST have `flex: 1 1 auto`
- AND `.cn-index-page__filter-select-input` MUST have `field-sizing: content`
