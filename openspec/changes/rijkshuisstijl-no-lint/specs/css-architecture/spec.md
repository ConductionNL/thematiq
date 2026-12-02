## MODIFIED Requirements

### Requirement: Layer 3 -- Organization Token Overrides
Token set CSS files MUST override `--nldesign-*` variables on `:root` for organization-specific values.

#### Scenario: Organization colors applied
- GIVEN the active token set is `amsterdam`
- AND `css/tokens/amsterdam.css` defines `--nldesign-color-primary: #004699`
- WHEN the CSS cascade resolves `--nldesign-color-primary`
- THEN the resolved value MUST be `#004699` (Amsterdam blue)
- AND all variables in Layers 4-7 referencing `--nldesign-color-primary` MUST use this value

#### Scenario: A set that defines lint tokens
- GIVEN the active token set defines `--nldesign-color-logo-background`, `--nldesign-size-lint` and `--nldesign-size-lint-height` with a colour and non-zero sizes in its own file
- WHEN the header renders
- THEN a colored lint/ribbon MUST appear behind the logo in that colour and size

#### Scenario: Non-lint theme (no logo background)
- GIVEN the active token set does NOT define `--nldesign-color-logo-background` (every shipped set, the `rijkshuisstijl` set included: brand decision 2 December 2026, no lint)
- WHEN the header renders
- THEN the lint pseudo-element MUST be invisible (0px width, transparent background from defaults)
- AND the logo MUST display in its natural colors without a filter

#### Scenario: Token set only overrides `:root` scope
- GIVEN a token set CSS file is loaded
- WHEN it declares CSS custom properties
- THEN all declarations MUST be on the `:root` selector
- AND no element-level selectors MUST be present in token set files
- AND this ensures clean override semantics with Layer 2
