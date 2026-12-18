# Proposal: Baarn's Today page

## Why
compdiff of the zuiddrecht demo with `STYLE=baarn` against the LpToday board (workspace-demo run
47320450888) flags the welcome banner (gradient and skyline in the primary blue; the board is one flat
panel in the deep blue) and the "Today first" heading (bold ink; the board draws it light in the blue
like every card title).

## What changes
- `css/token-overrides/baarn.css` section 7: the banner flat in `--baarn-color-blue-deep` with a 1px
  edge of the same blue and no background image; the attention widget heading weight 300 in
  `--nldesign-color-primary` on a 24px line.
- Only the `baarn` set changes. Zuiddrecht and every other set keep their banner and heading.
