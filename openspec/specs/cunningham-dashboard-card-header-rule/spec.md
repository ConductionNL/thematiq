# cunningham-dashboard-card-header-rule Specification

## Purpose
The Cunningham layer (`css/systems/lasuite/element-overrides.css`, loaded by the `lasuite` and `cunningham` design systems) removes the rule under the header of a widget card on a dashboard page. Created by change `cunningham-dashboard-card-header-rule` (archived 2026-10-30 under `openspec/changes/archive/`). Requirements: Cunningham draws no rule under a dashboard card title.

## Requirements

### Requirement: Cunningham draws no rule under a dashboard card title

Under a design system built on Cunningham, a nextcloud-vue widget card on a dashboard page SHALL draw no rule under its
title. The Nextcloud dashboard chrome and chromeless cards are unchanged.

#### Scenario: A dashboard under the cunningham set
@e2e exclude covered in part by tests/vitest/cunninghamCardHeaderRule.spec.js::removes the header border of a widget card on a dashboard page and ::leaves the Nextcloud dashboard chrome and a chromeless card alone (vitest: the Cunningham layer sets the card header's border to none, for those cards only); the dashboard drawn in a browser under the cunningham set has no test

- **GIVEN** a nextcloud-vue dashboard under the `cunningham` token set
- **THEN** no card draws a line between its title and its content
