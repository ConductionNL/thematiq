# Proposal: kvk-widget-strip-card

## Why
Board kvk/LpStart draws "Team registratie Utrecht" as a one-row strip card (padding 18px 22px, no rule under the
title). Live, compdiff kvk-LpStart flags its title 2.9px low (titleInsetTop 31.4 vs 28.5) and a rule over the body
that the board does not draw (header.separator 0 vs 1).

## What changes
kvk.css gains two per-placement widget properties, both with today's value as default:
- `--cn-widget-header-pad-top` (default 20px): the header's top padding.
- `--cn-widget-body-rule-width` (default 1px): the rule over a list card's first row.

A placement sets them through CnWidgetWrapper `styleConfig.cssVars` (launchpad seed). Every other card and every
other set is unchanged.
