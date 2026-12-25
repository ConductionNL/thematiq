# kvk-dashboard-card-scope Specification

## Purpose

TBD - created by archiving change kvk-dashboard-card-scope. Update Purpose after archive.

## Requirements

### Requirement: The kvk Dashboard card look applies to a page that greets as its heading

The kvk token overrides SHALL draw 18px card titles and chevron header links on a launchpad page that holds either a
ground greeting header or a title widget whose greeting is its heading, and on no other page.

#### Scenario: The KCC start page
@e2e exclude covered by tests/vitest/kvkDashboardCardScope.spec.js::closes a header link on a 14px chevron in the action colour, beside 18px titles, on a page that greets as its heading (vitest)

- **GIVEN** the KCC page whose title widget has `heading: 'greeting'`
- **WHEN** Esmee opens it with the kvk set active
- **THEN** each card title is 18px and each header link ends on a chevron

#### Scenario: The registratie start page
@e2e exclude covered by tests/vitest/kvkDashboardCardScope.spec.js::keeps 20px titles and plain header links on a page whose title carries figures (vitest)

- **GIVEN** the registratie page with a greeting band and no greeting heading
- **WHEN** Sanne opens it
- **THEN** its card titles stay 20px
