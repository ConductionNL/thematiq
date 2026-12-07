## MODIFIED Requirements

### Requirement: The Set Carries Layout Defaults
The entry's `layout` block MUST turn on the light workplace, the brand stripe, the soft selected
entry, the 264px navigation and the workplace header whose brand block draws the uploaded header
logo (`workplace_bar_logo: wordmark`). The set MUST size that logo as a 34px square with no gap
beyond the block's own, and MUST name the uploaded header logo, never a shipped image, as its
login watermark. An administrator's stored choice MUST win.

#### Scenario: Baarn resolves its layout
@e2e exclude Pure service logic: PHPUnit tests/Unit/Service/LayoutOptionsServiceTest.php
- GIVEN nothing stored
- WHEN the layout for `baarn` is resolved
- THEN it MUST be `light` with the stripe on the header and the login, the soft entry, a 264px
  navigation, the `workplace` header and the `wordmark` bar logo

#### Scenario: The bar logo is the board's arms
@e2e exclude Unit: vitest tests/vitest/baarnTokenSet.spec.js (sizes the bar logo as the board's 34px arms with 10px to the organisation)
- GIVEN the `baarn` set and an uploaded header logo
- WHEN the workplace bar renders
- THEN the logo MUST be drawn in a 34 by 34 box with no extra gap before the organisation

#### Scenario: No uploaded logo, no watermark
@e2e exclude Unit: vitest tests/vitest/baarnTokenSet.spec.js (names no image of its own for the watermark, only the uploaded header logo)
- GIVEN the `baarn` set and no uploaded header logo
- WHEN the login page renders
- THEN the watermark MUST resolve to `none`
