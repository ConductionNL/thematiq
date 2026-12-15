## ADDED Requirements

### Requirement: A set that holds launchpad's start page in a column holds its loading page there too

A token set that holds launchpad's loaded start page in a narrower column, or spaces its widget cards differently,
SHALL set launchpad's `--lp-first-paint-column-width` to that column's width and `--lp-first-paint-item-margin` to the
space between cards, so the loading page sits where the loaded page sits. A set that sets neither keeps launchpad's
full-width loading page with 8px between cards.

#### Scenario: The kvk set
- **GIVEN** the kvk set is active (its start page column is 1280px with 10px between cards)
- **WHEN** launchpad's start page shows its loading page at 1440px
- **THEN** the loading frames MUST sit where the loaded cards sit, within 1 px

#### Scenario: The zuiddrecht set
- **GIVEN** the zuiddrecht set is active
- **WHEN** the loading page shows
- **THEN** it MUST run the full width with launchpad's default 8px between cards
