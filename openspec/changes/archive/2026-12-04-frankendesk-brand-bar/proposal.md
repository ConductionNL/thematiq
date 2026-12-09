# La Frankendesk brand bar on board-look apps

## Why
compdiff on La Frankendesk (frankendesk#20, run 46656280914, board Header measured on /apps/dossiq/cases) flags the brand block: the 37px emblem where the board draws the 151 by 30px wordmark, the name 18px bold, the organisation 13px. Dossiq draws nextcloud-vue's CnBrandBar in the bar, which the set's and the hairline bar's thematiq-brand rules do not reach. The apps button is 44px with a primary icon, the bell icon primary, the search transparent without an edge.

## What changes
`css/token-overrides/frankendesk.css` only: CnBrandBar wordmark 151x30 in place of the emblem, caption 12px subtle, name 17px/600; apps button 40px, grid icon violet; bell icon in the text colour; the collapsed search a white 40px field with the field edge and 4px corners.

## Impact
Only the frankendesk set.
