# Design

Same mechanism as `kvk-widget-cards`: set-only overrides on the library's class names, with an id in the selector to
outrank the library's board-look rules (`.cn-look-board .cn-detail-page__header--board`, specificity 0,2,0 to 0,3,0).
No `!important`: no inline style reaches this header.

Row 2 moves above the title with `order: -1` instead of a library option: the boards that draw the header on the ground
(Zuiddrecht DqCase) keep row 2 under the title, and only the kvk set reorders.

Not done here: the annual-accounts board draws its top line red (#bc3f38) while the case is late. A per-status top line
needs the library to expose the status on the header (a class or a CSS variable); left as a follow-up.
