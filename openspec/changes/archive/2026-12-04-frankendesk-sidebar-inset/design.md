# Design: La Frankendesk sidebar insets

- Board Sidebar pads the panel `20px 14px` with `gap: 22px` between the button and the groups; a group caption
  pads `0 10px 6px`, rows pad `0 10px`. Live: the create button wrapper takes 20px 14px 14px and the list's 8px
  top makes the 22px.
- NcAppNavigationList draws `gap: 4px` between rows; with the set's 2px row margin that made a 46px pitch where
  the board has 42px. The lists drop their gap.
- The seam selector becomes `.app-navigation__list + :not(:empty)::before`: in NcAppNavigation (8.x) the footer
  slot follows the list, so the first footer block (CnAppNav's footer list, else the settings foldout) carries it.
- Labels, counts and which entry is current differ through the demo's manifest and route, not the set.
