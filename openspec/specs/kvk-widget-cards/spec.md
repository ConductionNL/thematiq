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

- **GIVEN** the kvk token set is active
- **WHEN** the start page renders its "Vandaag eerst" widget with no `cssVars`
- **THEN** the widget's top border is 4px in the highlight colour, its corners are square and its title is 20px

#### Scenario: One placement draws a red line

- **GIVEN** the kvk token set is active
- **WHEN** the "Termijnen in gevaar" placement sets `--cn-widget-accent-color` to the set's negative border colour
- **THEN** that widget's top line is red and every other widget keeps the orange line

#### Scenario: A registratiemedewerker's start page

- **GIVEN** the kvk token set is active
- **WHEN** the start page renders its "Vandaag eerst" widget
- **THEN** the widget's top border is 4px in the highlight colour and its corners are square
- **AND** its title is in the heading colour

#### Scenario: Zuiddrecht keeps its cards

- **GIVEN** the zuiddrecht token set is active
- **WHEN** a widget renders, with or without `cssVars`
- **THEN** it keeps its 12px corners and has no top line

### Requirement: A kvk list card rules its first row

While the kvk token set is active, the body of a widget card that is a list (not a chart, not a table with its own head)
SHALL carry a 1px top rule in the set's subtle background colour, inset 20px like its rows, as the boards rule every row.

#### Scenario: The KCC questions card

- **GIVEN** the kvk token set is active
- **WHEN** the "Vragen van het KCC" card renders its rows
- **THEN** a 1px rule in the ground colour lies between the title and the first row

#### Scenario: A chart card

- **GIVEN** the kvk token set is active
- **WHEN** "Werkvoorraad per medewerker" renders a chart
- **THEN** no rule lies under its title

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
