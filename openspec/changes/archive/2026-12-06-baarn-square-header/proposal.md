# Proposal: Baarn's top bar is square, as the DqHeader board draws it

## Why
The DqHeader board with `ds=baarn` draws a square bar: the search field, the create button, the
bell, the contacts button and the person's initials have no rounded corner, and the bell's unread
mark is a small square of the arms' gold. Workspace-demo run 47293579488 (zuiddrecht demo,
`STYLE=baarn`, with thematiq #2851, #2852 and #2860) flagged the round 22px corners of the search
field and the icon buttons, and the red round unread dot.

## What changes
- `css/token-overrides/baarn.css`, section 3: on the bar `--thematiq-icon-radius: 0` (every icon
  button of the bar reads it), `--thematiq-bell-unread` the arms' gold, and a square search field,
  initials and unread mark.

## What does not change
No shared stylesheet and no other set: the file loads only with the `baarn` set. The four pinned
apps the board does not draw are the demo's menu setting (`menu.pinned`), not the set's.
