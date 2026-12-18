# Design
The shared sheet lays an entry out as a grid (icon beside name and line). The kvk sheet overrides the entry to a
centred column with a higher-specificity `:root` prefix and repeats the folded rule, because its `display: flex
!important` would otherwise unfold folded cards. Icons take the set's highlight colour through `currentColor` (the
masked app icon and the inline SVG of an external app both draw in it).
