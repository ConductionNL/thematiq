# status-badge-neutral-tone Specification

## Purpose
A status pill without a status colour (the badge's default tone) takes the active set's neutral pill pair, so the workplace sets draw it as the boards' grey tint with grey pill text instead of Nextcloud's dark background with the main text.

## Requirements

### Requirement: A neutral status pill takes the set's neutral pill tokens

The status-badge scope SHALL draw a pill's default tone from `--nldesign-component-status-badge-neutral-background-color`
and `--nldesign-component-status-badge-neutral-color`, falling back to Nextcloud's own when a set declares neither. In the
Zuiddrecht-type sets the pair SHALL be the boards' grey tint and pill text, at least 4.5:1 in the light and in both dark
scopes.

#### Scenario: A neutral priority pill on the Taken board
@e2e exclude covered in part by tests/vitest/zuiddrechtTokenSet.spec.js::draws a neutral status pill in the boards' grey tint with grey text, readable, through the status-badge scope (vitest: the set's two tokens, their contrast and the scope that reads them); the pill drawn in a browser has no test

- **GIVEN** the Zuiddrecht set
- **WHEN** a `.cn-status-badge--default` pill renders
- **THEN** its fill is #F0F1F3 and its text #3D4047
