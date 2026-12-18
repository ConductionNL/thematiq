## ADDED Requirements

### Requirement: A typed melding has a ground and a line
`css/public-bridge.css` MUST declare `--utrecht-alert-ok-background-color`,
`--utrecht-alert-warning-background-color`, `--utrecht-alert-error-background-color` and the
matching `-border-color` roles. Each ground MUST read, in this order, the set's
`--nldesign-website-alert-<kind>-background-color`, its
`--nldesign-component-status-badge-<status>-background-color` (success, warning, error), and a
`color-mix()` of the status colour at 12% on `--nldesign-color-background` (white when unset).
Each line MUST read `--nldesign-website-alert-<kind>-border-color`, else the same mix at 40%.
A set MAY name `--nldesign-website-color-text`, the site's ink; the document, paragraph, lead and
heading roles MUST read it with `--nldesign-color-text` as the fallback.

#### Scenario: Zuiddrecht draws the Storing strip as its Home board does
@e2e exclude Static file check: tests/vitest/publicBridgeRoleLayer.spec.js resolves the bridge and the set the way a page does
- GIVEN a portal on `zuiddrecht`
- WHEN the error melding roles and the document colour are resolved
- THEN the ground MUST be #FDECEC and the line #E3A1A1
- AND the document, paragraph, lead and heading colours MUST be #1A1A1A
- AND the warning ground MUST be the set's badge wash #FFF4DE

#### Scenario: A set with a badge wash takes it
@e2e exclude Static file check: tests/vitest/publicBridgeRoleLayer.spec.js
- GIVEN a portal on `zuidwaard`, which names no melding colours
- WHEN the error, warning and ok grounds are resolved
- THEN they MUST be #FCEDEC, #FFF4DE and #E7F3EA
- AND the document colour MUST stay the set's #1B1C1D

#### Scenario: A set with neither mixes a wash from its status colour
@e2e exclude Static file check: tests/vitest/publicBridgeRoleLayer.spec.js
- GIVEN a portal on `amsterdam`
- WHEN the error ground and line are resolved
- THEN each MUST be a `color-mix()` of the set's error colour on white, 12% and 40%
- AND the document colour MUST be the set's text colour
