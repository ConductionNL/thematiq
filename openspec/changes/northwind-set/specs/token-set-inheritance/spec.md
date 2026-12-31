## ADDED Requirements

### Requirement: Northwind is Conduction 2026 with a white workplace bar (REQ-TSINH-004)
The token set `northwind` MUST extend `conduction-new` and override only the workplace header background, ink and hover tokens, to a white bar with navy ink whose text contrast is at least 4.5:1. In dark mode it MUST keep the dark layer of `conduction-new`. `conduction-new` itself MUST keep its cobalt bar. On the white bar, the bar's own marks (caption, emblem, user hexagon, notification badge) MUST read at 4.5:1 or more, in light mode only. Its `menu`, `app_menu` and `login` blocks MUST be those of `conduction-new`, because set metadata is not inherited through `extends`.

#### Scenario: Northwind wears its own set
@e2e exclude covered by tests/vitest/northwindTokenSet.spec.js::draws a white bar with navy ink above 4.5:1, hover included (vitest)
- GIVEN thematiq on main
- WHEN an admin picks the token set northwind
- THEN the workplace bar MUST be white with navy ink at 4.5:1 or more and no other token MUST differ from conduction-new

#### Scenario: Conduction itself is unchanged
@e2e exclude covered by tests/vitest/northwindTokenSet.spec.js::leaves conduction-new with its cobalt bar (vitest)
- GIVEN any instance on conduction-new
- WHEN it renders
- THEN its workplace bar MUST be cobalt with white ink

#### Scenario: The bar's own marks read on the white bar
@e2e exclude covered by tests/vitest/northwindTokenSet.spec.js::sets the bar tokens of conduction-new for a white bar, in light mode only (vitest)
- GIVEN the token set northwind in light mode
- WHEN the workplace bar renders
- THEN the caption, the user hexagon and the notification badge MUST read at 4.5:1 or more on white, and the emblem MUST be the coloured mark

#### Scenario: Northwind pins the same apps
@e2e exclude covered by tests/vitest/northwindTokenSet.spec.js::carries the menu, app menu and login of conduction-new (vitest)
- GIVEN the token set northwind
- WHEN the apps menu reads the set's defaults
- THEN the pinned and hidden apps, the app titles and the login texts MUST be those of conduction-new
