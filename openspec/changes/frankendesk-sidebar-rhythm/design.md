# Design: La Frankendesk sidebar rhythm

- Values are the board's: `gap: 2px` inside a group, `gap: 22px` between groups, the seam
  `margin: 12px 10px; border-top: 2px dashed #4844ad; opacity: 0.35`.
- The seam moves from a border on the foot to a `::before` on it, so it can be inset 10px without
  insetting the foot's rows.
- The overrides carry `:root` so they outrank the light workplace layout's id-strength rules; the
  first-child caption reset keeps its higher specificity, so an opening caption stays flush.
- Dark: no dark Sidebar board; the nav seam keeps the dark seam colour.
