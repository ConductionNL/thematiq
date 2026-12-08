## ADDED Requirements

### Requirement: A placement can open its body further under the title

The kvk set SHALL pad a widget header's bottom by `--cn-widget-header-gap`, falling back to 8px when unset.

#### Scenario: Unset keeps today's gap

- **GIVEN** a kvk widget card without `--cn-widget-header-gap`
- **WHEN** it renders
- **THEN** its header closes 8px above the body

#### Scenario: A placement sets a larger gap

- **GIVEN** a placement with `styleConfig.cssVars` `--cn-widget-header-gap: 19px`
- **WHEN** it renders
- **THEN** its header closes 19px above the body and no other card changes
