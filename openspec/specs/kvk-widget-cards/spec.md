# kvk-widget-cards Specification

## Purpose

TBD - created by archiving change kvk-widget-cards. Update Purpose after archive.

## Requirements

### Requirement: The kvk set draws a widget as a flat square card with a top line

While the kvk token set is active, every widget drawn by `CnWidgetWrapper` that is neither chromeless nor borderless
SHALL have a 1px border in `--color-border`, no shadow, and a title in the set's heading face and heading colour at
700. Its top border SHALL be `--cn-widget-accent-width` (default 4px) in `--cn-widget-accent-color` (default the
set's highlight colour), its radius `--cn-widget-radius` (default 0) and its title size `--cn-widget-title-size`
(default 20px). No other set SHALL change.

#### Scenario: A widget without its own properties
@e2e exclude covered by tests/vitest/kvkWidgetCards.spec.js::draws a square flat card with a 4px highlight line on top and tests/vitest/kvkWidgetCards.spec.js::sets the title in the heading face and colour (vitest)

- **GIVEN** the kvk token set is active
- **WHEN** the start page renders its "Vandaag eerst" widget with no `cssVars`
- **THEN** the widget's top border is 4px in the highlight colour, its corners are square and its title is 20px

#### Scenario: One placement draws a red line
@e2e exclude covered by tests/vitest/kvkWidgetCards.spec.js::draws a square flat card with a 4px highlight line on top (vitest)

- **GIVEN** the kvk token set is active
- **WHEN** the "Termijnen in gevaar" placement sets `--cn-widget-accent-color` to the set's negative border colour
- **THEN** that widget's top line is red and every other widget keeps the orange line

#### Scenario: A registratiemedewerker's start page
@e2e exclude covered by tests/vitest/kvkWidgetCards.spec.js::draws a square flat card with a 4px highlight line on top and tests/vitest/kvkWidgetCards.spec.js::sets the title in the heading face and colour (vitest)

- **GIVEN** the kvk token set is active
- **WHEN** the start page renders its "Vandaag eerst" widget
- **THEN** the widget's top border is 4px in the highlight colour and its corners are square
- **AND** its title is in the heading colour

#### Scenario: Zuiddrecht keeps its cards

@e2e exclude token-file rule, no page of its own; covered by tests/vitest/kvkWidgetCards.spec.js 'leaves the zuiddrecht overrides without a widget top line' and tests/vitest/zuiddrechtTokenSet.spec.js 'draws cards, panels, tabs and containers square' (vitest)

- **GIVEN** the zuiddrecht token set is active
- **WHEN** a widget renders, with or without `cssVars`
- **THEN** it keeps zuiddrecht's own square corners (`--cn-widget-radius: 0px`, the square-surfaces rule of 5 Dec 2026) and has no top line

### Requirement: A kvk list card rules its first row

While the kvk token set is active, the body of a widget card that is a list (not a chart, not a table with its own head)
SHALL carry a 1px top rule in the set's subtle background colour, inset 20px like its rows, as the boards rule every row.

#### Scenario: The KCC questions card
@e2e exclude covered by tests/vitest/kvkWidgetCards.spec.js::rules the first row of a list card in the ground colour, not a chart or a headed table (vitest)

- **GIVEN** the kvk token set is active
- **WHEN** the "Vragen van het KCC" card renders its rows
- **THEN** a 1px rule in the ground colour lies between the title and the first row

#### Scenario: A chart card
@e2e exclude covered by tests/vitest/kvkWidgetCards.spec.js::rules the first row of a list card in the ground colour, not a chart or a headed table (vitest)

- **GIVEN** the kvk token set is active
- **WHEN** "Werkvoorraad per medewerker" renders a chart
- **THEN** no rule lies under its title

### Requirement: A placement can open its body further under the title

The kvk set SHALL pad a widget header's bottom by `--cn-widget-header-gap`, falling back to 8px when unset.

#### Scenario: Unset keeps today's gap
@e2e exclude covered by tests/vitest/kvkWidgetCards.spec.js::closes the header 8px above the body unless a placement sets --cn-widget-header-gap (vitest)

- **GIVEN** a kvk widget card without `--cn-widget-header-gap`
- **WHEN** it renders
- **THEN** its header closes 8px above the body

#### Scenario: A placement sets a larger gap
@e2e exclude covered by tests/vitest/kvkWidgetCards.spec.js::closes the header 8px above the body unless a placement sets --cn-widget-header-gap (vitest)

- **GIVEN** a placement with `styleConfig.cssVars` `--cn-widget-header-gap: 19px`
- **WHEN** it renders
- **THEN** its header closes 19px above the body and no other card changes

### Requirement: A widget placement can set its header top padding and its body rule width

In the kvk set, a widget card SHALL read its header top padding from `--cn-widget-header-pad-top` (default 20px) and
the width of the rule over its first list row from `--cn-widget-body-rule-width` (default 1px).

#### Scenario: A one-row strip card
@e2e exclude covered by tests/vitest/kvkWidgetCards.spec.js::closes the header 8px above the body unless a placement sets --cn-widget-header-gap and tests/vitest/kvkWidgetCards.spec.js::rules the first row of a list card in the ground colour, not a chart or a headed table (vitest)

- **GIVEN** the kvk set and a placement with `--cn-widget-header-pad-top: 17px` and `--cn-widget-body-rule-width: 0`
- **WHEN** it renders
- **THEN** its header pads 17px at the top and no rule runs over its body

#### Scenario: An unset card is unchanged
@e2e exclude covered by tests/vitest/kvkWidgetCards.spec.js::closes the header 8px above the body unless a placement sets --cn-widget-header-gap and tests/vitest/kvkWidgetCards.spec.js::rules the first row of a list card in the ground colour, not a chart or a headed table (vitest)

- **GIVEN** a placement that sets neither property
- **WHEN** it renders
- **THEN** its header pads 20px at the top and a 1px rule runs over its first row

### Requirement: A single-row card's body sits on the row

In the kvk set, the body of a single-row widget card (`cn-widget-wrapper--single-row`) SHALL take no end padding and
no list inset, so the card's height is its 18px padding around the tallest part of the row and the title stays centred
on that row, as board kvk/LpStart draws the team strip.

#### Scenario: The team strip

@e2e exclude covered by tests/vitest/kvkWidgetCards.spec.js::sits the body of a single-row strip card on the row, with no end padding and no list inset (vitest); the 76px height needs a rendered page, so the rule that sets it is proven here and the pixel check stays with the shell-pixel-check scenario

- **GIVEN** the kvk set and the registratie start page with the team strip and its 38px initials
- **WHEN** the page renders at 1440px
- **THEN** the strip card is 76px high and its title sits 28.5px below the card's top edge
