## ADDED Requirements

### Requirement: The set draws every container with square corners
The `rijkshuisstijl` override layer MUST give every card, panel, container and tab panel in the
content area radius 0. Buttons, fields and dialogs MUST keep their radius. Other sets MUST NOT
change.

#### Scenario: The container radius rules
@e2e exclude Static file check: Vitest tests/vitest/rijkshuisstijlTokenSet.spec.js
- GIVEN the set's override layer
- THEN `.cn-look-board` inside the content area MUST set `--cn-board-card-radius` and
  `--cn-tab-radius` to 0
- AND the next-step card and the tab panel MUST be `border-radius: 0`
- AND no rule MUST set `--border-radius-element` or `--cn-board-control-radius`
