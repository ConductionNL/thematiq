# La Frankendesk's case list table head as board DqCases

## Why
compdiff frankendesk 20261205-0437 (DqCases): the first column's words start 74px into the table against the board's
58 (the board look's 60px selection column against the board's 44), and the live column heads carry a sort chevron the
board does not draw.

## What changes
`css/token-overrides/frankendesk.css`, on a board-look page only: the selection column 44px wide with the checkbox 14px
in, and no sort chevron beside a column head (sorting by a click on the head and `aria-sort` stay). Only the
frankendesk set; every other set is unchanged.
