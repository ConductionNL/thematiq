## ADDED Requirements

### Requirement: A set can keep the create button to apps with their own
With `--thematiq-quick-add-own-only: 1` in the active set's sheet, the top bar's create button MUST be hidden
while the open app has no create button of its own, and MUST show once the app draws one. Without the option
the button MUST show on every page as before.

#### Scenario: The start page with the option
- GIVEN a set with `--thematiq-quick-add-own-only: 1`
- WHEN a page of an app without its own create button is open (the Launchpad start page)
- THEN the bar MUST NOT show the create button
- AND the search field MUST take the freed room

#### Scenario: An app with its own create button
- GIVEN the same set on a Dossiq page whose navigation draws "Nieuwe zaak"
- THEN the bar MUST show the create button labelled "Nieuwe zaak"

#### Scenario: A set without the option
- GIVEN the zuiddrecht set
- THEN the create button MUST show on every page as before
