# Proposal: the Rijkshuisstijl draws the start pages' cards and greeting

## Why
The ministry measurement of 4 Dec 2026 (workspace-demo run 47285693764, lane RHP) flagged 42 high
on board `rijkshuisstijl/LpToday`: cards with 12px corners, 16px titles in body text, the page
running the full width (title at x 44, board 112) and the greeting in body text with a 16px light
line. The board draws the source's card: square, a cool-grey hairline, 24px bold lintblauw titles,
in a 1280px column.

## What changes
`css/token-overrides/rijkshuisstijl.css` section 9, tokens only: launchpad's column 1280px with
22px padding and 10px item margins (as the kvk set does for its start page); widget cards square
with a cool-grey 300 hairline, no shadow; header 20px 22px 8px; title 24px/1.25 bold lintblauw; body
22px in; greeting 40px lintblauw, its line 20px regular.

## Capabilities
- `rijkshuisstijl-token-set`: ADDED "The set draws the start pages' cards".

## Out of scope
Every other set. The cards' content (rows, figures, avatars) is launchpad seed.
