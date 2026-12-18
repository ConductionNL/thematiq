# Design: Baarn's app navigation

The board is the Zuiddrecht column drawn in Baarn's tokens, so the set's override file takes the
measures of `css/token-overrides/zuiddrecht.css` (the column, captions, entries, counts, footer and
settings rows) with radius 0 everywhere and the button at regular weight, as baarn.nl and the
board's `html[data-sc-ds="baarn"] button` rule set it.

The selected entry's label is a set variable, `--baarn-navigation-active-color`: the deep gold of
the arms in the light (7.0:1 on the gold wash), and in both dark scopes the label the soft style
gave it before, so the dark scheme does not change.

Decisions to confirm:
- The selected entry keeps the set's pale gold wash (#FAF3DB). The board draws #FCEDEC there: a
  Zuiddrecht literal the board build does not map to a role (design-system
  `scripts/screens/flatten.py` ROLES), so it shows a red tint in every design system.
- A count is ink on the gold (6.11:1, the set's badge tokens). The board draws white figures on the
  gold, 2.1:1, under WCAG AA.
