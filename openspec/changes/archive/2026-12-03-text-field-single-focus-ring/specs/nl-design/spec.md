## ADDED Requirements

### Requirement: A Focused Text Field Draws One Ring
Under the NL Design system a focused text field (NcInputField, NcTextArea, a plain text-type input
or textarea) MUST draw exactly one focus ring: a 2px solid outline in the opaque focus colour, laid
over the field's own edge, with no box shadow. The rule MUST outrank Nextcloud's own field ring.
No shipped set's sheet MAY draw a field outline or shadow of its own on top.

#### Scenario: The login field
@e2e exclude CSS rule shape: Vitest tests/vitest/textFieldFocusRing.spec.js
- GIVEN the KVK set and the login page
- WHEN the user name field has focus
- THEN the field MUST show one 2px ring in the focus colour following its radius
- AND no second ring or gap MUST show around it

#### Scenario: A plain input
@e2e exclude CSS rule shape: Vitest tests/vitest/textFieldFocusRing.spec.js
- GIVEN a plain `input type="text"` in a settings page
- WHEN it has focus
- THEN it MUST show the same single ring and no shadow
