# floating-label-hides-placeholder Specification

## Purpose
`css/systems/nldesign/theme.css` and `css/systems/high-contrast/element-overrides.css` restore `opacity: 0` for the placeholder of a field with a resting floating label. Created by change `floating-label-hides-placeholder` (archived 2026-10-30 under `openspec/changes/archive/`). Requirements: A resting floating label hides the placeholder.

## Requirements

### Requirement: A resting floating label hides the placeholder

A theme that sets placeholder opacity SHALL keep the placeholder of a field with a floating label (`.input-field` without `--label-outside`, and `.textarea__input` without `--label-outside`) hidden while the field has no focus. It SHALL do so by not reaching those placeholders, so Nextcloud's own `opacity: 0` applies, and SHALL NOT need a rule that hides a placeholder with `!important`.

#### Scenario: A labelled select at rest shows only its label
@e2e exclude covered by tests/vitest/floatingLabelPlaceholder.spec.js::hides the placeholder of a labelled NcSelect at rest and shows it on focus and tests/vitest/floatingLabelPlaceholder.spec.js::draws every placeholder in the theme's placeholder colour (vitest: NcSelect draws its search field as an NcInputField with the label inside)
- **GIVEN** the nldesign or high-contrast theme is active
- **WHEN** an NcSelect with `inputLabel` "Soort" and placeholder "Alle soorten" is at rest
- **THEN** the placeholder SHALL have opacity 0 and only "Soort" SHALL show
- **AND** on focus the placeholder SHALL show in the theme's placeholder colour


#### Scenario: A text area with its label inside shows only its label at rest
@e2e exclude covered by tests/vitest/floatingLabelPlaceholder.spec.js::leaves the placeholder of a field with its label inside hidden at rest and tests/vitest/floatingLabelPlaceholder.spec.js::shows that placeholder opaque once the field has focus and tests/vitest/floatingLabelPlaceholder.spec.js::makes placeholders opaque and tests/vitest/floatingLabelPlaceholder.spec.js::draws every placeholder in the theme's placeholder colour (vitest)
- **GIVEN** the nldesign or high-contrast theme is active
- **WHEN** an NcTextArea with label "Notitie" inside the field and a placeholder is at rest
- **THEN** the placeholder SHALL have opacity 0
- **AND** on focus the placeholder SHALL have opacity 1 in the theme's placeholder colour
- **AND** a field with its label outside, and a plain input, SHALL keep an opaque placeholder

