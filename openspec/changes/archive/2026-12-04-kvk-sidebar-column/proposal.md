---
kind: code
---

## Why

Board kvk/Sidebar against the KvK demo (1 December 2026, kvk-demo image run 46620553695): the
navigation runs edge to edge (entries and captions start 8px in, the active entry spans the full
column), counts are grey and red instead of orange, the create button has the 8px corner, and rows
are 40px where the board draws 42px. Dossiq draws its navigation in nextcloud-vue's board look,
whose counts are `.cn-app-nav__count`, not `.counter-bubble__counter`, so kvk's orange count rule
never matched.

## What changes

KVK only (css/token-overrides/kvk.css), the column as kvk/Sidebar draws it: 20px top and 14px side
padding, 22px between the create button and the groups, entries 2px apart, captions 6px above their
first entry and 22px below the group before, entries 42px and square, 10px in, a 20px icon 12px
from a 15px regular label; counts orange with dark figures in both count markups; the create
button's corner 4px. The same shape Zuiddrecht's sheet already gives its column, with the board's
numbers. No shared file changes, so no other set is touched.
