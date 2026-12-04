## ADDED Requirements

### Requirement: La Frankendesk's top bar has board Header's sizes
With the `frankendesk` set active, the top bar MUST draw the emblem 41 by 36px, 24px from the window's edge, the app's
name 17px bold in the ink, and the pinned apps 40px high, the open one bold in the link colour over a 2px line in the
link colour without a fill.

#### Scenario: The brand and the pins
@e2e exclude Static file check: tests/vitest/frankendeskWorkplace.spec.js reads the sheet
- GIVEN `css/token-overrides/frankendesk.css`
- WHEN the brand, brand bar and pin rules are read
- THEN the emblem MUST be `41px` by `36px`, the bar's `padding-inline-start` `26px`, the name `font-weight: 700` in
  `var(--frankendesk-workplace-ink)`, a pin `height: 40px` and the open pin `background: transparent`,
  `box-shadow: inset 0 -2px 0 var(--frankendesk-workplace-link)` and `font-weight: 700`

### Requirement: Every app that is not open sits on the soft blue in La Frankendesk's apps menu
With the `frankendesk` set active, the icon ground of every app tile that is not the open app, an organisation app
included, MUST be `--frankendesk-workplace-soft` (`#e3e3fd`).

#### Scenario: An organisation app
@e2e exclude Static file check: tests/vitest/frankendeskWorkplace.spec.js reads the sheet
- GIVEN `css/token-overrides/frankendesk.css`
- WHEN the rule for `a.app-item[data-thematiq-work]:not(.app-item--active) .app-item__circle` is read
- THEN its background MUST be `var(--frankendesk-workplace-soft)`
