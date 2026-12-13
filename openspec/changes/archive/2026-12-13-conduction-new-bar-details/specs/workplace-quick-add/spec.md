## ADDED Requirements

### Requirement: A set can write one word on the create button on every page
With `--thematiq-quick-add-labelled: 1` and `--thematiq-quick-add-generic-label: 1` in the active set's sheet,
the top bar's written create button MUST read "New" in the user's language on every page, whatever the open app
creates. Without the generic option the written button MUST keep the open app's own label, else the menu's
title. Without the labelled option the generic option MUST change nothing.

#### Scenario: The conduction-new set on a Dossiq page
- GIVEN the conduction-new set, which sets both options
- WHEN a Dossiq page whose navigation draws "Nieuwe zaak" is open in Dutch
- THEN the bar's create button MUST read "Nieuw"
- AND the word MUST be the button's accessible name

#### Scenario: A set with only the labelled option
- GIVEN the kvk set
- WHEN the same Dossiq page is open
- THEN the bar's create button MUST read "Nieuwe zaak"

#### Scenario: The generic option alone
- GIVEN a set with only `--thematiq-quick-add-generic-label: 1`
- THEN the create button MUST stay the round, unlabelled button named "Quick add"
