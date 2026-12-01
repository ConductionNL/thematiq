# La Frankendesk list page controls (DqCases)

## Why
compdiff on La Frankendesk (frankendesk#20, run 46656280914) flags the views on Dossiq's cases list: live draws
the board look's pills (ink when chosen, counts), board DqCases draws a joined group of 36px buttons (.f-seg),
the chosen one light violet with violet words, no counts. The page's create button is 8px corners, 14px words and
no edge where the board's .f-btn is 40px, 4px corners, 15px medium white words under a 1px violet edge.

## What changes
`css/token-overrides/frankendesk.css` only: a `--frankendesk-workplace-control-edge` token (#c5c6d5 light,
#7c7c93 dark); quick-filter tabs and saved-view chips under the board look as one joined group; their counts hidden;
the index page's primary header button as the board's .f-btn.

## Impact
Only the `frankendesk` set loads this file; conversation-thread chips keep the library look.
