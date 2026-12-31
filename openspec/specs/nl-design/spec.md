---
status: done
---

# NL Design System Compliance — Delta Spec

## Purpose
Updates the existing nl-design shared spec to reflect expanded token set support and component-level tokens.

## Requirements

### Requirement: Supported Token Sets
The nldesign app MUST support all organization token sets available in the `nl-design-system/themes` repository. Token sets are auto-generated from upstream JSON files and synchronized nightly via GitHub Actions.

#### Scenario: Custom municipality theme
@e2e exclude covered by tests/vitest/nlDesignTokenSets.spec.js 'every listed set with a design system has its token file' and 'an app adapts to a municipality: the Nextcloud primary variables read the set's primary token' (vitest: each listed set has its file, the Nextcloud primary variables read `--nldesign-color-primary`, and Amsterdam's file sets it to #004699; the rendered result in an app is not asserted here)

- GIVEN a municipality has a token set in the `nl-design-system/themes` repository
- WHEN their token set is selected in nldesign admin settings
- THEN all apps MUST adapt to that municipality's design tokens

#### Scenario: Incomplete token set renders correctly
@e2e exclude covered by tests/vitest/nlDesignTokenSets.spec.js 'a set that leaves tokens out falls back to a default for each of them' (vitest: Amsterdam's file leaves out the button and logo tokens and defaults.css declares each of them; the spec's own example `--nldesign-color-favorite` is now declared by Amsterdam, so the test uses tokens it really leaves out)

- GIVEN a municipality's token set defines only part of the token vocabulary (e.g. Gemeente Amsterdam defines its primary colors but no `--nldesign-color-favorite`)
- WHEN their token set is selected
- THEN the defined tokens MUST use the municipality's values
- AND undefined tokens MUST fall back to sensible defaults from `defaults.css`

### Requirement: Design Token Usage
All visual styling MUST use CSS variables from design tokens, NOT hardcoded values. Component-level tokens from the NL Design System MUST be available via the `--nldesign-component-*` prefix.

#### Scenario: Component uses color
@e2e exclude a stylesheet rule, no page of its own; covered by tests/vitest/nldesignNoHardcodedColour.spec.js::no nldesign declaration hardcodes a colour (vitest), which reads every nldesign stylesheet and asserts no declaration carries a literal hex or rgb colour
- GIVEN a UI component that needs styling
- WHEN colors are applied
- THEN it MUST use CSS variables (e.g., `var(--nldesign-color-primary)` or `var(--nldesign-component-button-primary-action-background-color)`)
- AND it MUST NOT use hardcoded hex/rgb values

#### Scenario: Component uses component-level token
@e2e exclude covered by tests/vitest/nlDesignTokenSets.spec.js 'a button takes its radius from the component token, which a set can set' (vitest: theme.css reads `var(--nldesign-component-button-border-radius)`, defaults.css falls back to the base radius and the KVK file sets its own value)

- GIVEN a button component that needs styling
- WHEN button-specific styling is applied
- THEN it MUST use component tokens (e.g., `var(--nldesign-component-button-border-radius)`)
- AND these tokens MUST resolve to organization-specific values when available

### Requirement: A Focused Text Field Draws One Ring
Under the NL Design system a focused text field (NcInputField, NcTextArea, a plain text-type input
or textarea) MUST draw exactly one focus ring: a 2px solid outline in the opaque focus colour, laid
over the field's own edge, with no box shadow. The rule MUST outrank Nextcloud's own field ring.
No shipped set's sheet MAY draw a field outline or shadow of its own on top.

#### Scenario: The login field
@e2e exclude covered by tests/vitest/textFieldFocusRing.spec.js::a focused text field draws one ring (NL Design) reaches NcInputField above the ring it replaces and tests/vitest/textFieldFocusRing.spec.js::a focused text field draws one ring (NL Design) draws a 2px solid outline in the opaque focus colour and tests/vitest/textFieldFocusRing.spec.js::a focused text field draws one ring (NL Design) lays the outline over the field edge, not outside it and tests/vitest/textFieldFocusRing.spec.js::a focused text field draws one ring (NL Design) drops every shadow, so no second ring and no halo (vitest)
- GIVEN the KVK set and the login page
- WHEN the user name field has focus
- THEN the field MUST show one 2px ring in the focus colour following its radius
- AND no second ring or gap MUST show around it

#### Scenario: A plain input
@e2e exclude covered by tests/vitest/textFieldFocusRing.spec.js::a focused text field draws one ring (NL Design) reaches a plain text input above the ring it replaces and tests/vitest/textFieldFocusRing.spec.js::a focused text field draws one ring (NL Design) draws a 2px solid outline in the opaque focus colour and tests/vitest/textFieldFocusRing.spec.js::a focused text field draws one ring (NL Design) drops every shadow, so no second ring and no halo (vitest)
- GIVEN a plain `input type="text"` in a settings page
- WHEN it has focus
- THEN it MUST show the same single ring and no shadow
