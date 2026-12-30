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
@e2e exclude covered by tests/vitest/zuiddrechtTokenContrast.spec.js::takes the boards grey tint and pill text in the light set (vitest): the Zuiddrecht set declares #F0F1F3 and #3D4047 as the neutral pill tokens and the status-badge scope reads them; that a rendered pill shows them needs the Taken board page, which the shared e2e instance does not give

- **GIVEN** the Zuiddrecht set
- **WHEN** a `.cn-status-badge--default` pill renders
- **THEN** its fill is #F0F1F3 and its text #3D4047
