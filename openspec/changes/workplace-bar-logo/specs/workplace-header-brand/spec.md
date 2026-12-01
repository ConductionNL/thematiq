## ADDED Requirements

### Requirement: Which Logo The Brand Block Draws Is A Layout Option
The app MUST store the choice in the app config key `workplace_bar_logo`: `emblem`, `wordmark`,
`none`, or empty for "follow the theme". A token set MAY name it in its `layout` block. `emblem`
MUST be what a set that names nothing gets, and MUST load no extra stylesheet. While the light
layout and a workplace header style are on, `wordmark` MUST load `css/header-bar-logo-wordmark.css`
and `none` MUST load `css/header-bar-logo-none.css`, after the workplace header's own sheet. The
wordmark sheet MUST hide the emblem of both brand blocks and draw `--image-logoheader` (falling
back to `--image-logo`) at the start of the block, scaled to fit 88 by 24 pixels without cropping,
followed by a divider in the border colour; it MUST use theme variables only, no colour literals.
The option MUST travel in the configuration bundle as `config.layoutOptions.workplaceBarLogo`.

#### Scenario: A set names the wordmark
@e2e exclude Pure service logic: PHPUnit tests/Unit/Service/LayoutOptionsServiceTest.php
- GIVEN a set whose layout block names `workplace_layout: "light"`, `header_style: "workplace"` and `workplace_bar_logo: "wordmark"`
- AND no stored choice
- WHEN the stylesheets are resolved
- THEN they MUST include `header-workplace` followed by `header-bar-logo-wordmark`

#### Scenario: A set that names nothing keeps the emblem
@e2e exclude Pure service logic: PHPUnit tests/Unit/Service/LayoutOptionsServiceTest.php
- GIVEN a set without `workplace_bar_logo`
- WHEN the options are resolved
- THEN `workplaceBarLogo` MUST be `emblem` and no `header-bar-logo-*` sheet MUST load

#### Scenario: Without the workplace header the option loads nothing
@e2e exclude Pure service logic: PHPUnit tests/Unit/Service/LayoutOptionsServiceTest.php
- GIVEN `workplace_bar_logo: "wordmark"` and the default header style
- WHEN the stylesheets are resolved
- THEN no `header-bar-logo-*` sheet MUST load

#### Scenario: The wordmark sheet draws the theming header logo
@e2e exclude Static file check: tests/vitest/layoutOptions.spec.js reads the sheet
- GIVEN `css/header-bar-logo-wordmark.css`
- WHEN it is read
- THEN it MUST hide `.thematiq-brand__emblem` and `.cn-brand-bar__emblem`
- AND it MUST draw `var(--image-logoheader` with `contain` sizing
- AND it MUST hold no hex or rgb colour literal

#### Scenario: An unknown logo choice is refused
@e2e exclude Pure controller logic: PHPUnit tests/Unit/Controller/LayoutControllerTest.php
- GIVEN a save request with `workplaceBarLogo: "banner"`
- WHEN it is handled
- THEN the answer MUST be HTTP 400 and nothing MUST be stored
