# La Frankendesk's header search as board Header draws it

## Why
compdiff 20261205-0349 (workspace-demo Image run 47473169609, thematiq e13f25b) measured the header search on
`/apps/dossiq/cases` white, in a 1px `#666` box with a 1px underline, 420px wide. Board Header draws it in the grey
field fill with no box and a 2px dark underline, 394px wide. The set already had the field rule, but
`css/header-hairline.css` loads after the set and its `.unified-search-menu button:not(.unified-search-input__field *)`
selector (specificity 2,2,2) beat the set's (2,2,1). The hairline sheet also caps the field at 420px.

## What changes
`css/token-overrides/frankendesk.css` only, so every other set is unchanged:
- the field rule takes `#header:not(#x)` and wins: grey fill, no box, 2px underline in the field edge, square, 40px;
- the field is at most 394px wide, which also leaves the pins more room before they fold.
