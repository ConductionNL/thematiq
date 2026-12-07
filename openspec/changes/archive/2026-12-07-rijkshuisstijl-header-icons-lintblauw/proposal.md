# The top bar's bell and contacts icons in lintblauw

## Why
Board `rijkshuisstijl/Header` draws the bell and contacts icons in lintblauw. Section 7c2 (#2922)
gave the trigger that colour, but the icon is a mask painted in its own `currentColor` and measured
ink (rgb 15 23 42) in workspace-demo run 47505260067: two of the board's eight Header flags.

## What changes
- `css/token-overrides/rijkshuisstijl.css` section 7c2: the icon elements carry
  `color: var(--nldesign-color-primary)`.
- Only the rijkshuisstijl set loads the file; other sets do not change.
