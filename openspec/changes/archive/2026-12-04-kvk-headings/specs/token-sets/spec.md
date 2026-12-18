## ADDED Requirements

### Requirement: The KVK Set Draws Headings In Its Heading Face And Colour
With the KVK set active, headings MUST use the set's heading font family (Ciutadella first, then
Roboto), weight and colour, by mapping `--kvk-basis-heading-*` onto the generic
`--nldesign-component-heading-*` tokens in the set's own override file. In the dark, heading
colours MUST follow the set's dark heading colour. A list page title in the board look MUST be
32px in the heading face and colour. No other set's headings may change.

#### Scenario: Headings read the set's heading tokens
@e2e exclude Static file check: tests/vitest/kvkHeadings.spec.js reads the sheet
- GIVEN `css/token-overrides/kvk.css`
- WHEN its `:root` heading block is read
- THEN `--nldesign-component-heading-font-family` MUST be `var(--kvk-basis-heading-font-family)`
- AND `--nldesign-component-heading-color` MUST be `var(--kvk-basis-heading-color)`

#### Scenario: Dark headings keep the set's dark heading colour
@e2e exclude Static file check: tests/vitest/kvkHeadings.spec.js reads the sheet
- GIVEN `css/token-overrides/kvk.css`
- WHEN the rule for `:root body[data-theme-dark]` that sets heading colours is read
- THEN every heading colour token, levels 1 to 6 included, MUST be `var(--kvk-basis-heading-color)`

#### Scenario: The list title is 32px
@e2e exclude Static file check: tests/vitest/kvkHeadings.spec.js reads the sheet
- GIVEN `css/token-overrides/kvk.css`
- WHEN the rule for `.cn-page-header__title` is read
- THEN its size MUST be `32px` and its colour `var(--nldesign-component-heading-color)`
- AND it MUST name `--nldesign-color-on-surface` as the heading colour, which the design system's
  heading-visibility rule paints with `!important`

#### Scenario: Navigation section labels keep the body face
@e2e exclude Static file check: tests/vitest/kvkHeadings.spec.js reads the sheet
- GIVEN `css/token-overrides/kvk.css`
- WHEN the rule for `.app-navigation-caption__name` (an h2) is read
- THEN its font family MUST be `var(--nldesign-font-family)` with `!important`

#### Scenario: Ciutadella has a fallback
@e2e exclude Static file check: tests/vitest/kvkHeadings.spec.js reads the token file
- GIVEN `css/tokens/kvk.css`
- WHEN `--kvk-basis-heading-font-family` is read
- THEN it MUST name Ciutadella first and a shipped face after it
