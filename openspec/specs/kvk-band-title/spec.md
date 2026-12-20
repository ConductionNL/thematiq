# kvk-band-title Specification

## Purpose

TBD - created by archiving change kvk-band-title. Update Purpose after archive.

## Requirements

### Requirement: The kvk set tells the greeting band from the Dashboard greeting

With the kvk set, a launchpad page whose title widget shows figures SHALL keep 20px card titles and plain header
links, and its title's date line SHALL be 15px in the heading colour and its sentence 17px 300.

#### Scenario: The registratie start page
@e2e exclude covered by tests/vitest/kvkGreetingAndGround.spec.js::dates launchpad's title with figures in the heading colour at 15px, and keeps its page out of the 18px dashboard titles (vitest)
- **GIVEN** the kvk set and the registratie page whose title greets with four figures
- **WHEN** the page renders
- **THEN** "Vandaag eerst" has a 20px title
- **AND** the date line above the greeting is in the heading colour
