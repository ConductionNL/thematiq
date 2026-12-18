# Proposal: the La Frankendesk bar ends as board Header draws it

## Why
compdiff 20261205-0949 (workspace-demo run 47504873658) measured the top bar's search field 380px wide against
board Header's 394px, on boards Header and AppMenu. Every part before the field and inside the user chip matched;
the chip sat 30px from the window's edge where the board draws 20px, and the bell 12px from the divider where the
board draws 10px. The field is the part that gives way, so it lost the 14px.

Cause: La Frankendesk runs on La Suite. Its element sheet pads the bar 18px, and nothing zeroed Nextcloud core's
12px end margin on `.header-end` (the nldesign sheet does, so KvK and Zuiddrecht never had it). The divider before
the person took css/top-bar-no-contacts.css's `12px 6px`. The chevron took La Suite's header icon blue where the board
draws it in the subtle grey.

## What changes
css/token-overrides/frankendesk.css only:
- the bar's end padding 20px (from 513px up, as the start's 24px);
- `.header-end` end margin 0;
- the divider before the person `10px 6px` (board: the bell, 4px gap plus 6px, the divider, 6px, the person);
- the user chip's chevron in `--frankendesk-workplace-subtle`.

## Impact
Only the frankendesk set. No shared sheet changes, so Zuiddrecht, KvK and the other sets are untouched.
