# Proposal: kvk-widget-css-vars

## Summary

The kvk set's widget card rules read five per-widget custom properties with
the set's current values as fallbacks: `--cn-widget-accent-color`,
`--cn-widget-accent-width`, `--cn-widget-border-color`, `--cn-widget-radius`
and `--cn-widget-title-size`.

## Motivation

Board kvk/LpTeamLead draws most widgets as the set does (4px orange line,
square, 20px petrol title) but not all: the deadline table has a red line, and
"Team vandaag" and "Agenda" are hairline cards with 8px corners and an 18px
title. compdiff flags those cards on the team lead page. The set's rules are
`!important`, so a placement cannot override them; a custom property it sets
(nextcloud-vue `styleConfig.cssVars`, #2626) can.

## Scope

`css/token-overrides/kvk.css` only. Unset, every fallback is today's value, so
no widget changes until a placement sets a property. No other set is touched.
