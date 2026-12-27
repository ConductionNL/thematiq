## ADDED Requirements

### Requirement: Square surface corners come from one shared sheet

A token set MAY name `surface_corners: "square"` in its `layout` block. While the option resolves to `square`, the radius tokens of cards, tabs, widgets, detail headers, board cards and the content container MUST be set to zero by one shared stylesheet. A set keeps only values that are its own, never a copy of the shared block.

#### Scenario: A fix lands everywhere

@e2e exclude covered by the per-set vitest specs that read the shared sheet (tests/vitest/baarnTokenSet.spec.js, zuiddrechtTokenSet.spec.js, frankendeskWorkplace.spec.js) and tests/Unit/Service/LayoutOptionsServiceTest.php (the sheet is in each naming set's stylesheet list) (vitest, phpunit)

- GIVEN the sets that name `surface_corners: "square"`
- WHEN a shared radius fix is made in `css/surface-corners-square.css`
- THEN every one of those sets shows it without a per-set copy

#### Scenario: A set that does not ask keeps its radii

@e2e exclude covered by tests/Unit/Service/LayoutOptionsServiceTest.php, the expected stylesheet lists of the sets that do not name the option (phpunit)

- GIVEN a set that does not name the option
- WHEN a page renders with it
- THEN `surface-corners-square` is not among its layout stylesheets

#### Scenario: The administrator's choice wins

@e2e exclude covered by tests/Unit/Service/LayoutOptionsServiceTest.php::testTheAdministratorsCornerChoiceWinsOverTheSet (phpunit)

- GIVEN a set that names `square`
- WHEN the administrator stores `surface_corners` as `default`
- THEN the shared sheet is not loaded for that set
