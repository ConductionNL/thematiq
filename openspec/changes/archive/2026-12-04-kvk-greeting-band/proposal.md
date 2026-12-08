# The kvk set draws a launchpad greeting with figures on a full-width band

## Why

Ruben (1 Dec 2026, BUILD-BRIEF "Pixel-perfect rule", lane KD2): the registratie start page must match board kvk/LpStart.
The board (and kvk/LpTeamLead) draws the greeting and its figures on a band in the subtle accent background
(#e6f2f5) that spans the window under the header bar, closed by a 1px line in the subtle border colour (#d9d9d9);
the date line above the greeting is 15px in the heading colour. compdiff at kvk-demo cb913df reported the band as
missing; since the start page column (kvk-start-page-column) the greeting sat in a 1280px card instead.

## What changes

- `css/token-overrides/kvk.css` (loaded only while the kvk set is active): the grid item that holds a header widget
  with figures (`.cn-header-widget--with-figures`) paints the band as a spread shadow clipped to the window's sides
  and to 1px under the item; its card chrome goes. The date line of such a header is 15px in the heading colour.

Generic: launchpad and the library are untouched; Zuiddrecht and every other set keep their start pages exactly.
