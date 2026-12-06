# Design
- Set-scoped overrides in the set's own sheet, no new option: the rules exist for the La Suite bundle's header
  geometry, which only this set wears with the workplace bar.
- `!important` where the rule must outrank an `!important` it meets: La Suite's `padding-inline: 18px !important`
  and its `#header .header-end svg { color: ... !important }`; the core margin and the divider for symmetry with
  sheets whose load order is not fixed (top-bar-no-contacts.css loads with the page).
- The divider selector names both forms (`:has(+ #user-menu)` and `:has(+ #contactsmenu + #user-menu)`), so it
  holds whether the contacts menu is on or off.
