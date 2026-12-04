# Proposal: Baarn's app navigation as the DqSidebar board draws it

## Why
The DqSidebar board with `ds=baarn` is the workplace column in Baarn's colours and square corners.
Workspace-demo run 47293579488 (zuiddrecht demo, `STYLE=baarn`) flagged all 18 parts: 34px rows
8px in (board 42px, 14px in, 235px wide), 14px regular labels (15px medium), a rounded 34px create
button in semibold (square, 42px, regular), captions 8px in and too dark, round crimson counts
(square gold), no rule on the column's end, an ink label on the selected entry (the deep gold).

## What changes
- `css/token-overrides/baarn.css`, section 4: the column, the button, the captions, the entries,
  the selected entry's label, the counts and the footer and settings rows, with zuiddrecht.css's
  measures and every corner square.

## What does not change
No shared stylesheet and no other set: the file loads only with the `baarn` set. The dark scheme
keeps the selected entry's label it had.

## Also: the apps menu (board AppMenu)
The same run flagged the menu's round panel (16px), tiles (10px) and icons, the bold ink "Apps"
title (the board: light, in the blue) and the panel 34px right of the board's. Section 5 of
`css/token-overrides/baarn.css` squares them, sets the title light in the primary blue and moves
the panel with the generic `--thematiq-app-menu-shift-x`.
