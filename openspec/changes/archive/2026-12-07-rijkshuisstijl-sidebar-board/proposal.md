# Proposal: the Rijkshuisstijl draws its Sidebar board and the header's and login's measured parts

## Why
The first ministry measurement (workspace-demo run 47285693764, 4 Dec 2026; lane RHP) flagged the
navigation of every app (board `rijkshuisstijl/Sidebar`, 25 high): Nextcloud's 300px panel with
34px rows in 14px body text, a rounded create button and red counts, where the board draws a
264px panel with 54px rows in 20px link blue. The header (17 high) lacked the map at the start of
the brand block, because the set ships no emblem file, and drew the person as a pale disc. The
login page (2 high) drew the heading in body text and the password button filled.

## What changes
Only `css/token-overrides/rijkshuisstijl.css`, tokens only:
- 7b: the map (the set's own logo, `--nldesign-logo-url`) 40 by 48 before the organisation; the
  search field at most 320px with 17px words; the person a 36px lintblauw disc with white initials
  and a 13px role in cool grey 700.
- 8: the navigation of board Sidebar: 264px panel with a hairline, padded 20px 14px; a 48px square
  lintblauw create button with 20px bold words; 54px rows 2px apart, a 20px icon 8px from 20px
  words in the link blue (`foreground-link`); the open row bold in the text colour, no fill or
  rail; 24px lintblauw count pills with 14px bold figures; captions 14px bold capitals tracked
  0.06em in cool grey 700.
- 6b: the login heading in lintblauw, 85px under the lint; the work-account button 48px with 20px
  bold words; the password button outlined in lintblauw with 20px words.

## Capabilities
- `rijkshuisstijl-token-set`: ADDED "The set draws the Sidebar board".

## Out of scope
Every other set (nothing shared changes; the navigation width is set in the set's layer, not the
shared `navigation_width` option, so the CSS injection golden is unchanged). The navigation's
entries (Dossiers, Nota's, Kamervragen, Te paraferen) are the ministry demo's Dossiq configuration,
not this set.
