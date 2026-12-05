# The La Frankendesk board-look rules reach a list page

## Why
The live list (board DqCases, measured 5 Dec 03:17 UTC) showed none of #2884's or #2911's rules: the trail stayed
under the title, the count line 14px and 24px down. nextcloud-vue's CnAppRoot puts `.cn-look-board` on NcContent
(`#content-vue`), which sits ABOVE `#app-content-vue`; CnIndexPage carries no look class. Every frankendesk rule written
as `#app-content-vue .cn-look-board ...` therefore only reached a CnDetailPage (which carries its own class) and never
an index page.

## What changes
- Every such selector in `css/token-overrides/frankendesk.css` reads
  `:is(.cn-look-board #app-content-vue, #app-content-vue .cn-look-board) ...`: the same specificity, reaching both the
  app root's board look and a detail page's own.
- A vitest guard refuses a selector that only reaches a board look inside `#app-content-vue`.

## Scope
frankendesk set only. Other sets and the library are untouched.
