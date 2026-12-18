# Design
Every colour stays a `--frankendesk-workplace-*` value per scheme, so the light and both dark scopes change in one place each. The token file keeps the parent `lasuite` values (frankendeskTokenSet.spec.js forbids drift), so the muted role is set on the workplace variables, which every frankendesk rule already reads.

The focus ring reads the card and link variables, so the dark scheme rings in #bec5f0 with a #25252f gap. Board SignInDark draws a 2px #bec5f0 outline on its fields; the set uses the same ring as the light boards for one focus language (focus states are not in the static boards compdiff measures).

## Decisions to confirm
- Dark field edge stays #7c7c93: the board's #69697d measures 2.43:1 on the #2f303d field, under the 3:1 a control's edge needs (WCAG 1.4.11).
- The selected DqCases tab counter (#3e3b98 on #dde2f5) and the Element unread counter (#4844ad on white) are not set here: the live page has no tab row or Element counter yet to style (Dossiq tabs and the launchpad Element widget come first).
