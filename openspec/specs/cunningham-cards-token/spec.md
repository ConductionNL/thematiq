# cunningham-cards-token Specification

## Purpose
A set marks that it follows Cunningham's cards with a token in its own token file: `--nldesign-component-dashboard-card-header-border-style: none`. Created by change `cunningham-cards-token` (archived 2026-10-30 under `openspec/changes/archive/`). Requirements: A set that follows Cunningham's cards drops the dashboard card header rule.

## Requirements

### Requirement: A set that follows Cunningham's cards drops the dashboard card header rule

A token set SHALL be able to mark that it follows Cunningham's cards by declaring
`--nldesign-component-dashboard-card-header-border-style: none`; under the nldesign system a nextcloud-vue dashboard
card SHALL then draw no rule under its title. A set that declares nothing SHALL keep the card's own rule.

#### Scenario: OpenRegister's dashboard under Zuiddrecht
@e2e exclude covered in part by tests/vitest/cunninghamCardsToken.spec.js::is read by the nldesign layer, with the card's own solid rule as the fallback and ::is declared by zuiddrecht, which follows Cunningham (vitest: Zuiddrecht declares the marker and the layer turns it into the card header's border style); OpenRegister's dashboard drawn in a browser has no test

- **GIVEN** the Zuiddrecht set, which declares the marker
- **THEN** OpenRegister's dashboard cards draw no line under their titles
