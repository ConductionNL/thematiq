# Proposal: kvk-widget-header-gap

## Why
Board kvk/LpTeamLead sets its bar and list cards ("Werkvoorraad per medewerker", "Team vandaag") under a title row
with its own bottom margin plus the card's flex gap: the first row starts 19-22px under the title. The kvk set closes
every widget header 8px above the body, so live the first row sits 8-12px under the title (compdiff gapBelowTitle).
Other kvk boards (kvk/Dashboard, kvk/LpStart) measure right at 8px, so the default must stay.

## What changes
- kvk.css: the widget header's bottom padding reads `--cn-widget-header-gap`, default `8px` (today's value).
- A placement sets it through CnWidgetWrapper `styleConfig.cssVars` (launchpad seed). Neutral for every other set and
  for every kvk card that does not set it.
