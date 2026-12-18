# Design: La Frankendesk apps menu cards

- The card rules follow the kvk set's card menu (css/token-overrides/kvk.css) with the board's own numbers:
  `padding: 14px 10px 12px`, `gap: 6px`, 4px corners, grid gap 8px. A card measures 14 + 44 + 6 + 18.75 + 6 + 15
  + 12 + 2 = 117.75px, the board's one-line height; a purpose line that wraps adds its 15px (board 132.8).
- The icon ground is the `.app-item__circle` itself (44px, 4px corners); the configured glyph is its `::before`
  mask at 26px, an external system's inline svg is sized 26px too.
- The open app's ground is the card colour (white in light), every other app the active tint, an external
  system the hover grey with the glyph in the text colour, as the board.
- Spacing between the parts follows the board's 14px flex gap: the title row adds 6px to the 8px grid gap, the
  systems heading and the footer a 6px margin; the heading's seam is `2px dashed` in the navigation seam token.
- The bell: `.notifications-button__icon` paints its mask in its own `color`, which the notifications app sets
  while something is unread; the set fixes it to the text colour.
- Remaining menu differences are configuration of the demo, not the set: the Create row and the Dashboard tile
  (frankendesk seed), the app list (installed apps).
