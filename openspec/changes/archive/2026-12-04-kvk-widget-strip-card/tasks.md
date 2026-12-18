# Tasks
- [x] kvk.css header top padding and first-row rule width as widget properties
- [x] vitest
- [x] launchpad kvk seed sets them on the team strip: launchpad#2942 (--cn-widget-header-pad-top 27.5px, --cn-widget-body-rule-width 0)
- [x] compdiff kvk-LpStart re-measured (done-thematiq 4 Dec ~01:00Z, sandbox kvk stack with launchpad 84e2474's seed: the header pad-top did not reach the title, because a single-row card's header has no box (display: contents) and kvk.css's list-body rule gave the body 12px end padding and a 20px inset. Fixed in kvk.css with a single-row body rule; re-measured: strip card rect.h 76 = board, titleInsetTop 28.4 vs 28.5, separator 0; LpTeamLead 0 flagged, Dashboard and LpStart only their data flags.)
- [x] single-row body rule in kvk.css, vitest tests/vitest/kvkStripCard.spec.js
