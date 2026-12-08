# The kvk Dashboard card look follows launchpad's greeting title

## Why
kvk.css draws the kvk/Dashboard cards (18px titles, header links ending on a chevron) only on a launchpad page holding a
ground header (`:has(.cn-header-widget--ground)`). Launchpad converts a ground header into its title widget, and the KCC
page now seeds that title widget in greeting mode (launchpad #2910), so the scope never matched: compdiff on kvk/Dashboard
measured 20px titles on every card.

## What changes
- The scope also matches `.lp-title-widget--greeting-heading` (the title widget greeting as the heading). kvk.css only;
  other sets and kvk/LpStart / kvk/LpTeamLead (no greeting heading) are unchanged.
