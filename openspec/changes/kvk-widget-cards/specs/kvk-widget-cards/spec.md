## ADDED Requirements

### Requirement: The kvk set draws a widget as a flat square card with a top line

While the kvk token set is active, every widget drawn by `CnWidgetWrapper` that is neither chromeless nor borderless
SHALL have radius 0, a 1px border in `--color-border`, a 4px top border in the set's highlight colour, no shadow, and a
title in the set's heading face and heading colour at 20px 700. No other set SHALL change.

#### Scenario: A registratiemedewerker's start page

- **GIVEN** the kvk token set is active
- **WHEN** the start page renders its "Vandaag eerst" widget
- **THEN** the widget's top border is 4px in the highlight colour and its corners are square
- **AND** its title is in the heading colour

#### Scenario: Zuiddrecht keeps its cards

- **GIVEN** the zuiddrecht token set is active
- **WHEN** a widget renders
- **THEN** it keeps its 12px corners and has no top line
