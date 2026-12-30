# kvk-detail-header-card Specification

## Purpose

TBD - created by archiving change kvk-detail-header-card. Update Purpose after archive.

## Requirements

### Requirement: The kvk set draws a record's header as a square card with a top line

While the kvk token set is active, the header of a detail page in the board look SHALL be a card on the main background
with radius 0, a 1px border in `--color-border`, a 4px top border in the set's highlight colour, padding 22px 24px, its
pills and step line above the name, and the name in the set's heading face and heading colour at 30px. No other set
SHALL change.

#### Scenario: A counter registration
@e2e exclude covered by tests/vitest/kvkDetailHeaderCard.spec.js::draws a square card with a 4px highlight line on top and tests/vitest/kvkDetailHeaderCard.spec.js::puts the pills and the step line above the name (vitest)

- **GIVEN** the kvk token set is active
- **WHEN** Sanne opens case HR-2026-0412
- **THEN** the header is a white card with a 4px highlight line on top and square corners
- **AND** the case type pill, the status pill and "stap 4 van 5" stand above the name

#### Scenario: Zuiddrecht keeps its header on the ground
@e2e exclude covered by tests/vitest/kvkDetailHeaderCard.spec.js::leaves the zuiddrecht overrides without a header card (vitest)

- **GIVEN** the zuiddrecht token set is active
- **WHEN** a case page renders
- **THEN** its header has no top line and stays on the page ground

### Requirement: The kvk header puts its actions under the name when the page asks for it

While the kvk token set is active and a detail header in the board look carries `cn-detail-page__header--actions-below`
(CnDetailPage `headerActionsBelow` or `headerActionsBelowWhen`), the header SHALL stand its pills first, then the name
and its line, then the actions on a row of their own starting at the left, above the stages. Without that class the
actions stay on the pills row at the right.

#### Scenario: A late annual accounts filing
@e2e exclude covered by tests/vitest/kvkDetailHeaderCard.spec.js::puts the actions on a row of their own under the name when the header asks and tests/vitest/kvkDetailHeaderCard.spec.js::puts the pills and the actions on the first row, the name under them (vitest)

- **GIVEN** the kvk token set is active and the deponering case type puts its actions below
- **WHEN** Lotte opens case HR-2026-0349
- **THEN** "Herinnering sturen", "Deponering registreren" and "Signaal aan het OM verzenden" stand under the name, from the left
- **AND** on case HR-2026-0412 the actions stay on the pills row at the right

### Requirement: The company's tab strip ends the kvk header card

When a record page draws its tab strip in the header (nextcloud-vue `tabsInHeader`), the kvk set SHALL end the header card with it: no padding under the strip, the strip across the card's full width under a hairline in the subtle border token, the open tab in the accent text token with a 3px line in the action token along its foot, as kvk/DqCompany draws it.

#### Scenario: A company's header card
@e2e exclude covered by tests/vitest/kvkDetailHeaderCard.spec.js::ends the company card with its tab strip across the card (vitest)
- **GIVEN** the kvk set and dossiq's company page with `tabsInHeader`
- **WHEN** Groenwerk Van Dijk B.V. opens
- **THEN** the header card SHALL end with Overzicht, Vestigingen 1, Functionarissen 2, ... with Overzicht marked by the magenta line, flush with the card's sides and foot

### Requirement: The kvk set pads a record page as the record boards do

While the kvk token set is active, a detail page in the board look SHALL be padded 24px 32px 48px (the library's board look pads every page 24px 28px), as kvk/DqCaseSoleProprietorship, kvk/DqCaseAnnualAccounts, kvk/DqCompany, kvk/PqCompany and kvk/PqContactMoment draw it. No other set and no other page kind SHALL change.

#### Scenario: The header card starts where the board draws it
@e2e exclude covered in part by tests/vitest/kvkDetailHeaderCard.spec.js::pads a record page 24px 32px 48px as the record boards do (vitest: the kvk override pads a record page and draws the card as the board does). Not asserted: the rendered 57px start of the name on case HR-2026-0412, which needs a browser and the seed.
- **GIVEN** the kvk token set is active
- **WHEN** Sanne opens case HR-2026-0412
- **THEN** the header card's name starts 32px + 1px + 24px from the content area's left edge, as on kvk/DqCaseSoleProprietorship

### Requirement: The kvk header keeps the record boards' vertical rhythm

While the kvk token set is active, a detail page in the board look SHALL draw its breadcrumb as 13px text with the header card 19px under its 16px row (the boards: 20px under a 15px line), the meta line beside the pills ('HR-2026-0412 · stap 4 van 5 · behandelaar ...', a company's 'ingeschreven ... · voortzetting van ...') as 13px text in one 15px line 10px under the pills, and the name 8px under the pills row; the rows after the name keep the card's row gap. On a screen of 1024px or wider the navigation's fold button SHALL NOT be drawn, as the kvk boards draw none (it covered the breadcrumb's first letters). No other set SHALL change.

#### Scenario: The name stands where the boards draw it
@e2e exclude covered in part by tests/vitest/kvkDetailHeaderCard.spec.js::stands the name 8px under the pills row, whatever the card's row gap and ::draws the meta line as one 15px line, 10px under the pills (vitest: the vertical rhythm above the name). Not asserted: the 214px, 189px and 214px name tops on the three seeded records, which need a browser and the seed.
- **GIVEN** the kvk token set is active, at 1440px
- **WHEN** Sanne opens case HR-2026-0412, case HR-2026-0349 or company Groenwerk Van Dijk B.V.
- **THEN** the name's top SHALL be at 214px, 189px and 214px, as on kvk/DqCaseSoleProprietorship, kvk/DqCaseAnnualAccounts and kvk/DqCompany
- **AND** the breadcrumb SHALL start at the content's left edge with no button over it
