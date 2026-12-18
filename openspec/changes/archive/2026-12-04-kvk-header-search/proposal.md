---
kind: code
---

## Why

compdiff of the KvK demo against board kvk/Header (1 December 2026): the search field is
Nextcloud's grey pill and the written magenta create button lies over it. kvk.css styled
`.unified-search__button`, which Nextcloud 34 does not render (its field is
`.unified-search-input__button`), and the field is centred absolutely in the bar, so a written
create button (wider than the round plus) runs under it. The brand block's organisation line is
13px and the app name body ink; the board draws 12px and the heading face in petrol.

## What changes

- KVK (css/token-overrides/kvk.css): with the written create button the search field stays in the
  flow of the bar's end, as the shared sheet already lays it out with pinned apps, so the button and
  the field never overlap (kept in the set's sheet: the shared sheet is on the layout CSS budget
  every Zuiddrecht page pays). The field is white with a 1px grey edge, 40px, 4px corners,
  up to 420px and right beside the create button; the organisation line 12px, the app name in the
  heading face and colour.

No shared file changes; Zuiddrecht keeps its centred field.

The logo, "Kamer van Koophandel", the pinned apps and the role line are seed configuration (lane KH).
