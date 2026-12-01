## ADDED Requirements

### Requirement: A Set Can Ask For A Written Create Button
With the custom property `--thematiq-quick-add-labelled` set to `1` on the root, the top bar's Quick add button MUST
carry a visible label: the text of the open app's navigation create button, else the Quick add menu's title. The
label MUST be the button's accessible name (no `aria-label`). Without the property the button MUST stay the round,
unlabelled button with the `Quick add` label.

#### Scenario: Unlabelled by default
@e2e exclude Unit-tested in tests/vitest/headerCreate.spec.js (jsdom)
- GIVEN no set property
- WHEN the bar is drawn
- THEN the button MUST have `aria-label` "Quick add" and no `.thematiq-quick-add__label`

#### Scenario: The open app's own words
@e2e exclude Unit-tested in tests/vitest/headerCreate.spec.js (jsdom)
- GIVEN `--thematiq-quick-add-labelled: 1` and an app navigation create button reading "Nieuwe zaak"
- WHEN the bar is drawn
- THEN the button MUST read "Nieuwe zaak" and carry no `aria-label`

### Requirement: The KVK Set Draws The End Of Its Top Bar As The Board
With the KVK set active the top bar MUST be 75px high with its row under the 6px band, the create button MUST be
written, 40px high, in the set's action colour with 4px corners, the search field MUST be white, 40px high, at most
420px wide with 4px corners, the new-notification mark MUST use the set's badge colour and the avatar MUST be a
36px petrol circle. Other sets MUST keep the 68px bar and the round button.

#### Scenario: The sheet draws the board
@e2e exclude Static file check: tests/vitest/kvkHeader.spec.js reads the sheet
- GIVEN `css/token-overrides/kvk.css`
- WHEN it is read
- THEN it MUST set `--header-height: 75px`, `--thematiq-quick-add-labelled: 1` and the rules above from set tokens
- AND `css/workplace-layout.css` MUST still set `--header-height: 68px`
