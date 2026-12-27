# button-tokens-not-forced Specification

## Purpose
An NcButton gets the button tokens through the Nextcloud variables it reads, `--font-weight-element` and `--border-radius-element`, in a zero-specificity rule, so the per-variant scopes in component-scopes.css (a primary or secondary button's own token) still decide for their variant. Created by change `button-tokens-not-forced` (archived 2026-10-30 under `openspec/changes/archive/`). Requirements: Button weight and corner are tokens, not forced values.

## Requirements

### Requirement: Button weight and corner are tokens, not forced values

The nldesign layer SHALL hand the button weight, corner and border width tokens to buttons without `!important`: to an
NcButton through `--font-weight-element` and `--border-radius-element`, and to a core plain button through a rule of
core's own specificity.

#### Scenario: A component draws its own button weight
@e2e exclude covered in part by tests/vitest/buttonTokensNotForced.spec.js::gives an NcButton its weight and corner through the two Nextcloud variables, in a rule with no specificity and ::gives the border width to an NcButton and the weight, corner and width to a plain button, none of them forced (vitest: the button rules of theme.css carry no !important and the NcButton rule has no specificity); the root-level --font-weight-element and --border-radius-element are still set with !important and are overridden on the button element by the rule above, and a component rule winning in a browser has no test

- **GIVEN** a component rule more specific than core's that sets a button's font weight
- **THEN** that weight shows, and no theme rule forces the token's weight over it
