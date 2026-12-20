# kvk-dashboard-cards Specification

## Purpose

TBD - created by archiving change kvk-dashboard-cards. Update Purpose after archive.

## Requirements

### Requirement: The kvk set draws the Nextcloud dashboard cards as their board

While the kvk token set is active, a widget card on a launchpad page that holds a ground header SHALL draw its title at
18px and close a header link that sits in the header on a 14px chevron in the action colour; every widget header link
SHALL use the set's link colour. No other set SHALL change.

#### Scenario: A KCC colleague's dashboard
@e2e exclude covered by tests/vitest/kvkDashboardCardScope.spec.js::closes a header link on a 14px chevron in the action colour, beside 18px titles, on a page that greets as its heading (vitest)

- **GIVEN** the kvk token set is active and the page opens with a ground greeting
- **WHEN** the card "Mijn werk" renders with its link "Werkvoorraad" in the header
- **THEN** the title is 18px and "Werkvoorraad" is followed by a chevron in the action colour

#### Scenario: The registration start page keeps its titles
@e2e exclude covered by tests/vitest/kvkDashboardCardScope.spec.js::keeps 20px titles and plain header links on a page whose title carries figures (vitest)

- **GIVEN** the kvk token set is active and the page opens with a greeting band, not a ground greeting
- **WHEN** the card "Mijn werkvoorraad" renders
- **THEN** its title stays 20px and its link has no chevron
