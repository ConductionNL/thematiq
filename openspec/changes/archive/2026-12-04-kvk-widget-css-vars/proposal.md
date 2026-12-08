# Proposal: kvk-widget-css-vars

## Why
Board kvk/LpTeamLead draws most widget cards with the 4px orange line, but not all:
"Termijnen in gevaar" has a red line, "Team vandaag" and "Agenda" are hairline cards with
8px corners and an 18px title. The kvk set forces one look on every widget, so these cards
cannot match their board.

## What changes
The kvk widget rules read the widget's own `--cn-widget-accent-color`,
`--cn-widget-accent-width`, `--cn-widget-radius` and `--cn-widget-title-size`, with the
current values as fallbacks. A placement sets them through CnWidgetWrapper
`styleConfig.cssVars` (nextcloud-vue #2626). Unset, nothing changes. Other sets are untouched.
