# Design: named apps sit behind More

`arrange()` in `js/app-menu.js` filters hidden entries, then folds everything past
`columns × rowsAboveFold`. With `folded`, the entries it names move to the end of the list and
the cut becomes `min(columns × rowsAboveFold, entries not folded)`. Everything after the cut is
the rest, so the toggle (`[data-thematiq-row="toggle"]`, "More"/"Fewer") is drawn and the folded
apps take orders from 1000 up, as any overflow does. An external app named in `folded` follows
the same path unless `externalOpen` sets it apart.

PHP: `folded => []` in `AppMenuSettings::DEFAULTS`; the generic list check (`AppMenuOrder::clean`)
validates it. Not in `PERSONAL`: a person cannot set it, and the personal policy does not
apply to it.
