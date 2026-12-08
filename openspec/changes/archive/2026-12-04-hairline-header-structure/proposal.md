---
kind: code
---

## Why

Lane FH restructured the La Frankendesk Header board after the KvK one (design-system #1295): the
divider now stands right of the organisation and app label, the apps button comes right after it and
before the pinned apps, and the search is a field after the pins (at most 420px) instead of a button
at the bar's end. The bell carries the number of unread notifications in a violet badge. The hairline
bar (`header_style: hairline`, worn only by the frankendesk set) still drew the old board: a line
between logo and label, a 44px apps button, icon pins and a search button at the end.

## What changes

- `css/header-hairline.css` (loaded only while the header style resolves to `hairline`): no line
  between logo and label (the brand block's own divider right of the label stays); the apps button a
  40px square with the controls' corners; pins as their names, 36px high, 12px in, 4px apart, the open
  one on the light primary; the search a field 16px after the pins (`flex: 1 1 200px`, 160 to 420px,
  40px, a 1px edge, the magnifier 14px in, the muted placeholder), the bell and the person 4px apart
  after it, 6px either side of the divider before the person.
- `css/token-overrides/frankendesk.css`: `--thematiq-bell-count: 1` (the generic bell-count option,
  #2550) with an 18px violet badge and white 11px figures; pin and field colours from the set's
  workplace tokens.

Zuiddrecht, kvk and every other set: untouched (no other set wears the hairline bar or loads the
frankendesk override sheet).
