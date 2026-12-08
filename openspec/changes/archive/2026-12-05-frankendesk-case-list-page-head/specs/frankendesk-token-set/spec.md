## ADDED Requirements

### Requirement: La Frankendesk's list page head follows board DqCases
With the `frankendesk` set active, a content area (`#app-content-vue`) holding an index page MUST have no margin, no
radius and no fill, the navigation toggle MUST be hidden from 1024px, a board-look index page MUST be padded
`24px 32px 48px`, its header trail MUST take the first grid row at 13px in `--frankendesk-workplace-subtle` without
the current crumb, the title the second row on a `36px` line, and the header buttons rows 1 to 3 aligned to the end.

#### Scenario: The list head
@e2e exclude Static file check: tests/vitest/frankendeskWorkplace.spec.js reads the sheet
- GIVEN `css/token-overrides/frankendesk.css`
- WHEN the list page rules are read
- THEN the content area's `margin` MUST be `0` and its `background` `transparent`, the index page's `padding`
  `24px 32px 48px`, the trail's `grid-row` `1` and `font-size` `13px`, the title's `grid-row` `2` and `line-height`
  `36px`, and the buttons' `grid-row` `1 / span 3` with `align-self: end`
