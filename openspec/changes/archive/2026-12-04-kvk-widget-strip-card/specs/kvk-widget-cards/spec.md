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

### Requirement: A single-row card's body sits on the row

In the kvk set, the body of a single-row widget card (`cn-widget-wrapper--single-row`) SHALL take no end padding and
no list inset, so the card's height is its 18px padding around the tallest part of the row and the title stays centred
on that row, as board kvk/LpStart draws the team strip.

#### Scenario: The team strip

- **GIVEN** the kvk set and the registratie start page with the team strip and its 38px initials
- **WHEN** the page renders at 1440px
- **THEN** the strip card is 76px high and its title sits 28.5px below the card's top edge
