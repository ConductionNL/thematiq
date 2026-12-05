# The frankendesk state tab's label on the board's 18px line

## Why
compdiff frankendesk 20261205-0835 (thematiq 458ae84, #2923 in): DqCases tabs active/inactive lineHeight still 15 vs
18. #2923 set the line on the tab, but the library's `.cn-quick-filter-bar__label` inside it sets `line-height: 1`.

## What changes
In `css/token-overrides/frankendesk.css` only: the same 18px line on the tab's label span. No other set loads this file.
