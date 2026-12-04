# Proposal: Zuiddrecht navigation rows at the DqSidebar board's height

## Why
compdiff (zuiddrecht 20261204-0846, DqSidebar) measures every navigation row 34px high at 14px regular with square
corners; the board draws 42px rows at 15px medium with the controls' radius. zuiddrecht.css sets those values, but only
as min-height on the entry, and the library pins the row to its 34px clickable area. The Baarn set had the same defect
and was fixed in #2882 with a :root-strength row rule.

## What changes
- zuiddrecht.css: the rows of the navigation list (not the footer) get height and min-height 42px with :root strength;
  the row's wrapper gets 15px, weight 500 and the controls' radius (8px).

## Impact
Only the zuiddrecht token set. Other sets unchanged. Footer rows keep 40px.
