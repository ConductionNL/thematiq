# La Frankendesk on La Suite's contextual roles

## Why
design-system #1297 (merged 1 Dec 2026) moved every La Frankendesk board (Header, Sidebar, SignIn, SignInDark, LpToday, DqCases) to La Suite's contextual roles. The live set still draws the older values: muted text #6b6b80/#75758a, square grey counters, a 13px subtle table head on white, an outline focus on the login page only, and the older dark surfaces.

## What changes
`css/token-overrides/frankendesk.css` only:
- muted and subtle text #69697d (gray-550) in the light scheme;
- navigation counters as 22px pills (radius 11px, 12px/500, #303040 on #e6e6ee);
- the data grid head 12px/500 in the text colour without a fill, the hover grey behind the row under the pointer;
- La Suite's focus ring on every link, button and field: no outline, `0 0 0 1px` card colour, `0 0 0 4px` link colour;
- the dark scheme on board SignInDark: page #1b1b23, card #25252f, field #2f303d, hairline #3a3a4c, links and seam #bec5f0, muted #a9a9bf.

## Impact
Only the frankendesk set. No token file, layout option or shared stylesheet changes, so KvK, Zuiddrecht and every other set are untouched.
