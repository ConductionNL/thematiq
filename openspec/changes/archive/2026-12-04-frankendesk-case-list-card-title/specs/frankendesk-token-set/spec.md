## MODIFIED Requirements

### Requirement: La Frankendesk's case list follows board DqCases
With the `frankendesk` set active, the board look's `--cn-board-card-radius` MUST be `0`, a board-look list's
`.cn-index-page__main--table` and `.cn-table-container` MUST have square corners, the title column's cell
(`td.cn-table-col--title`) and any link in it MUST be in `--frankendesk-workplace-ink` without an underline, the board
toolbar's search input MUST have the `--frankendesk-workplace-field` fill, no box and a `2px` underline in
`--frankendesk-workplace-field-edge`, and a list person chip's initials MUST be 700 on `--frankendesk-workplace-soft`.

#### Scenario: The card, the title, the search and the chip
@e2e exclude Static file check: tests/vitest/frankendeskWorkplace.spec.js reads the sheet
- GIVEN `css/token-overrides/frankendesk.css`
- WHEN the list rules are read
- THEN `--cn-board-card-radius` MUST be `0` and the index card's `border-radius` `0`, the title cell's `color` the ink
  and `text-decoration` `none`, the search input's `background-color` the field grey with a `2px` underline, and the
  initials `700` on the soft blue
