# La Frankendesk's case list trail, tabs row and filter select as board DqCases

## Why
compdiff frankendesk 20261205-0545 (DqCases, run 47485430401): the title sits 26px low (titleY 144.9 against 119)
because NcBreadcrumbs draws the trail's crumb as a 44px button 24px in with an underline; the state tabs measure
513px wide against the board's 1112 (the tablist only as wide as its tabs); the toolbar sits 45px under the tabs'
hairline against the board's 20; the "Zaaktype: Alle" select stretches to its longest case type; the Kolommen
trigger is 14px in against 16.

## What changes
`css/token-overrides/frankendesk.css`, on a board-look page only: the trail's crumbs flat (no height, padding, edge or
underline), the tabs' tablist takes the row, the tabs row and the search row lose their 12px margins when the page draws
its quick filters as a tabs row, a filter select is as wide as its words (`field-sizing: content`), and a tertiary
column chooser beside the title is 16px in. Only the frankendesk set; every other set is unchanged.
