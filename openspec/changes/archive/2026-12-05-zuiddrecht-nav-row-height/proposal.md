# Proposal: Zuiddrecht navigation rows at the shell canon's 34px

## Why
compdiff (zuiddrecht 20261204-0846, DqSidebar) measured every navigation row 34px high at 14px; the DqSidebar board drew
42px rows at 15px medium. A first fix (f5fb7d4) moved zuiddrecht.css to 42px with :root strength, which broke the shell
canon checked by same-shell-every-page (Ruben 27 Nov 2026, decision 2: navigation rows 34px in every app).

Decision 5 Dec 2026 11:10Z (coordinator, delegated by Ruben, FINISH-ORDER DECISIONS): option (a): the shell canon stays
at 34px. The 42px row rule goes, this change is amended to 34px/14px, and the DqSidebar/AppSidebar boards are redrawn
to 34px/14px to match OrFiles and LpSidebar. thematiq#2943 and #2944 (both moving to 42) are held.

## What changes
- zuiddrecht.css: the :root-strength 42px row rule is removed; the entry, link and label values read 34px / 14px, so
  the set no longer differs from the shell canon. Footer rows keep 40px; the primary button keeps 42px.
- design-system: the DqSidebar and AppSidebar boards are redrawn to 34px rows at 14px.

## Impact
Only the zuiddrecht token set and two boards. Reversible: one CSS rule and two spec values.
