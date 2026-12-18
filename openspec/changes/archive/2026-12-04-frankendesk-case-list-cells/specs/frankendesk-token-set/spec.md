## ADDED Requirements

### Requirement: La Frankendesk's case list follows board DqCases
With the `frankendesk` set active, a board-look list's `.cn-table-container` MUST have square corners, the title
column's link MUST be in `--frankendesk-workplace-ink` without an underline, the board toolbar's search input MUST
have the `--frankendesk-workplace-field` fill, no box and a `2px` underline in `--frankendesk-workplace-field-edge`,
and a list person chip's initials MUST be 700 on `--frankendesk-workplace-soft`.

#### Scenario: The card, the title, the search and the chip
@e2e exclude Static file check: tests/vitest/frankendeskWorkplace.spec.js reads the sheet
- GIVEN `css/token-overrides/frankendesk.css`
- WHEN the list rules are read
- THEN the card's `border-radius` MUST be `0`, the title link's `color` the ink and `text-decoration` `none`, the
  search input's `background-color` the field grey with a `2px` underline, and the initials `700` on the soft blue
