## ADDED Requirements

### Requirement: La Frankendesk lays out launchpad in the column of board LpToday
With the `frankendesk` set active, `#launchpad-app .launchpad-container` MUST be at most 1280px wide with 24px
inline padding and 8px GridStack item margins; the widget wrapper inside a title widget with figures MUST draw no
border, corners or background; a labelled tile MUST be `--frankendesk-workplace-card` under a 1px
`--frankendesk-workplace-line` with 4px corners. The rules MUST be in `css/token-overrides/frankendesk.css`.

#### Scenario: Column, band and tiles follow the board
@e2e exclude Static file check: tests/vitest/frankendeskWorkplace.spec.js reads the sheet
- GIVEN `css/token-overrides/frankendesk.css`
- WHEN the launchpad rules are read
- THEN the column MUST be 1280px with 24px padding, the band wrapper borderless and the tile white with a 1px line

#### Scenario: Other sets keep their launchpad layout
@e2e exclude Static file check: the rules are only in the frankendesk override file
- GIVEN any set other than `frankendesk`
- WHEN a launchpad dashboard loads
- THEN it MUST look as before
