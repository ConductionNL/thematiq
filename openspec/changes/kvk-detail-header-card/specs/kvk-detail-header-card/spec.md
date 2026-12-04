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

### Requirement: The company's tab strip ends the kvk header card

When a record page draws its tab strip in the header (nextcloud-vue `tabsInHeader`), the kvk set SHALL end the header card with it: no padding under the strip, the strip across the card's full width under a hairline in the subtle border token, the open tab in the accent text token with a 3px line in the action token along its foot, as kvk/DqCompany draws it.

#### Scenario: A company's header card
- **GIVEN** the kvk set and dossiq's company page with `tabsInHeader`
- **WHEN** Groenwerk Van Dijk B.V. opens
- **THEN** the header card SHALL end with Overzicht, Vestigingen 1, Functionarissen 2, ... with Overzicht marked by the magenta line, flush with the card's sides and foot
