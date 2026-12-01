## ADDED Requirements

### Requirement: The kvk set draws a row mark in the board's colours
In the kvk set a table row mark MUST be the negative colour when overdue, the warning colour when due soon and the
accent-1 colour otherwise, run inside the row's 12px padding, and the marked cell's text MUST start 12px after it.

#### Scenario: an overdue case in a kvk list card
- GIVEN the kvk set and an object list with `content.rowMark`
- WHEN a row's date has passed
- THEN its bar is `--kvk-basis-color-negative-border-default` and its title starts 16px into the first cell
