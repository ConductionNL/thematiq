# La Frankendesk person chip

## Why
compdiff on La Frankendesk (frankendesk#21, run 46656366209) flags every "IC" chip in the cases list: 12px bold where board DqCases draws 11px semibold, violet on the light violet. More of Ines's rows raise the medium count.

## What changes
`css/token-overrides/frankendesk.css` only: the initials chip in a board-look table (not the neutral one) 11px/600, `--frankendesk-workplace-link` on `--frankendesk-workplace-active`, 8px before the name.

## Impact
Only the frankendesk set.
