## ADDED Requirements

### Requirement: The kvk set draws a record's header as a square card with a top line

While the kvk token set is active, the header of a detail page in the board look SHALL be a card on the main background
with radius 0, a 1px border in `--color-border`, a 4px top border in the set's highlight colour, padding 22px 24px, its
pills and step line above the name, and the name in the set's heading face and heading colour at 30px. No other set
SHALL change.

#### Scenario: A counter registration

- **GIVEN** the kvk token set is active
- **WHEN** Sanne opens case HR-2026-0412
- **THEN** the header is a white card with a 4px highlight line on top and square corners
- **AND** the case type pill, the status pill and "stap 4 van 5" stand above the name

#### Scenario: Zuiddrecht keeps its header on the ground

- **GIVEN** the zuiddrecht token set is active
- **WHEN** a case page renders
- **THEN** its header has no top line and stays on the page ground
