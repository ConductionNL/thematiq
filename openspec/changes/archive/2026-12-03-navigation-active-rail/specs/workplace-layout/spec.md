## ADDED Requirements

### Requirement: The selected navigation entry may be drawn as a rail
`navigation_active_style` MUST also accept `rail`. With `rail` resolved, the page MUST load
`navigation-active-rail` after `navigation-width` and MUST NOT load `navigation-active-soft`. The stylesheet MUST
draw the selected entry on the primary's light tint with a straight inset rail in the primary on its inline start,
`--thematiq-navigation-rail-width` wide (2px when unset), square corners and a 700 label in the primary, and MUST
write no colour literal.

#### Scenario: The rail is a value of the option
@e2e exclude Pure service logic: PHPUnit tests/Unit/Service/LayoutOptionValuesTest.php
- GIVEN the option `navigation_active_style`
- WHEN the value `rail` is checked
- THEN it MUST be accepted
- AND `header_style` MUST NOT accept it

#### Scenario: La Frankendesk names the rail
@e2e exclude Pure service logic: PHPUnit tests/Unit/Service/LayoutOptionsServiceTest.php reads the shipped manifest
- GIVEN no stored choice and the active set `frankendesk`
- WHEN the stylesheets are resolved
- THEN they MUST be `workplace-layout`, `header-workplace`, `header-hairline`, `navigation-width`, `navigation-active-rail` and `page-watermark`, in that order

#### Scenario: Other sets keep their entry
@e2e exclude Static manifest check: tests/vitest/layoutOptions.spec.js
- GIVEN the shipped sets other than `frankendesk`
- WHEN their layout blocks are read
- THEN none MUST name `rail`
