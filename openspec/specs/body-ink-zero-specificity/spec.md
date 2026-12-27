# body-ink-zero-specificity Specification

## Purpose
The body text colour is set on `:where(body)` only, with zero specificity and no `!important`, and inherited. Created by change `body-ink-zero-specificity` (archived 2026-10-30 under `openspec/changes/archive/`). Requirements: The body text colour is inherited, never forced.

## Requirements

### Requirement: The body text colour is inherited, never forced

The nldesign layer SHALL set the body text colour on `body` only, with zero specificity and without `!important`, so a
component's own text colour (for example `--color-text-maxcontrast`) is drawn.

#### Scenario: Muted text in a card
@e2e exclude covered in part by tests/vitest/bodyInkSpecificity.spec.js::is set once, on :where(body) and ::carries no !important (vitest: the nldesign layer sets the body colour on :where(body) only, without !important, so a component's own colour outranks it); the card's muted line drawn in a browser has no test

- **GIVEN** the Zuiddrecht set
- **WHEN** a card draws its empty line in `--color-text-maxcontrast`
- **THEN** the line is rgb(94, 97, 104), not the main text colour
