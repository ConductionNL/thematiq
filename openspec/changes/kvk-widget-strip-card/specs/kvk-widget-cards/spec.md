## ADDED Requirements

### Requirement: A widget placement can set its header top padding and its body rule width

In the kvk set, a widget card SHALL read its header top padding from `--cn-widget-header-pad-top` (default 20px) and
the width of the rule over its first list row from `--cn-widget-body-rule-width` (default 1px).

#### Scenario: A one-row strip card

- **GIVEN** the kvk set and a placement with `--cn-widget-header-pad-top: 17px` and `--cn-widget-body-rule-width: 0`
- **WHEN** it renders
- **THEN** its header pads 17px at the top and no rule runs over its body

#### Scenario: An unset card is unchanged

- **GIVEN** a placement that sets neither property
- **WHEN** it renders
- **THEN** its header pads 20px at the top and a 1px rule runs over its first row
