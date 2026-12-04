# Delta: token-sets

## ADDED Requirements

### Requirement: A set that squares its widget cards squares launchpad's loading cards too

A token set whose loaded widget cards are square SHALL set launchpad's `--lp-first-paint-card-radius` to `0px`, and a
set whose loaded cards carry a top line SHALL set `--lp-first-paint-card-accent` to that line, so the loading page
looks like the loaded page. A set that sets neither keeps launchpad's default loading card.

#### Scenario: The kvk set
- **GIVEN** the kvk set is active
- **WHEN** launchpad's start page shows its loading cards
- **THEN** they MUST be square with the 4px orange line along the top, as the loaded widget cards

#### Scenario: The zuiddrecht set
- **GIVEN** the zuiddrecht set is active
- **WHEN** the loading cards show
- **THEN** they MUST keep launchpad's default corner and frame
