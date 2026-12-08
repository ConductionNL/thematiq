## MODIFIED Requirements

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
