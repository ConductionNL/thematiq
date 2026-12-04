# Tasks
- [x] kvk.css header top padding and first-row rule width as widget properties
- [x] vitest
- [x] launchpad kvk seed sets them on the team strip: launchpad#2942 (--cn-widget-header-pad-top 27.5px, --cn-widget-body-rule-width 0)
- [ ] compdiff kvk-LpStart re-measured (done-thematiq 4 Dec ~00:30Z, sandbox kvk stack, launchpad 84e2474: header.separator 0 = board; still flagged titleInsetTop 34.4 vs 28.5 and card 88 vs 76 px. The launchpad seed sets --cn-people-avatars-size 38px (board 32); with 32 px injected the title is still 31.4 vs 28.5, the pre-change value: in the single-row layout (cn-widget-wrapper--single-row) the header has no box, so --cn-widget-header-pad-top does not move the title. Needs a single-row title offset in nextcloud-vue or kvk.css.)
