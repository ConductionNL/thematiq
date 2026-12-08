# Baarn: the launchpad's status tags and app tag square, the More label at 400

## Why
Board LpToday with `&ds=baarn` (workspace-demo run 47527711947) draws the status tags of a card's record list ("My
cases": the counts and each row's status) and the attention card's app tag ("dossiq") as square tags, 20px tall,
12px 600 on an 8px side pad, work in progress in the light blue #E8F2F9 with the deep blue #156299. Live drew the
library's round pill (10px ends, 13px, 10px pad) in the purple tone, and the app tag as a round grey pill. The "More"
button's label stayed bold (600) under the 400 the set gives the button, because the library's label sets its own
weight. compdiff flagged 4 badges (shape, colour, font) and the More button on LpToday, LpStart and LpDepartment.

## What changes
`css/token-overrides/baarn.css` section 10, scoped to `#launchpad-app`: the record list's purple tone becomes the
light blue with the deep blue, its badges square 20px 12px 600 on an 8px pad, the attention app tag square in the
light grey with the ink, and the More label at 400. No other set and no other app changes.
