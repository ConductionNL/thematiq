# The frankendesk navigation as board Sidebar v2 draws it

## Why
The 4 Dec 09:45 measurement of board `frankendesk-Sidebar` (workspace-demo Image run 47306692473,
thematiq 30518906) flagged every entry's words at 40px in (board 44), the current entry at 400
(board 700) and the group captions at 500 (board 700). The light workplace layout loads after the
set's sheet and sets the entry gap (10px) and the name weight (400) on equal or longer selectors.

## What changes
- `css/token-overrides/frankendesk.css`, navigation section: entries 12px in with a 12px gap
  (`:root` and !important), the current entry bold with a 2px rail in the link colour at its start,
  captions 700.
- Nothing shared changes; only the frankendesk set loads this sheet.
