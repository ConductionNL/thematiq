## ADDED Requirements

### Requirement: Northwind is Conduction 2026 with a white workplace bar (REQ-TSINH-004)
The token set `northwind` MUST extend `conduction-new` and override only the workplace header background, ink and hover tokens, to a white bar with navy ink whose text contrast is at least 4.5:1. In dark mode it MUST keep the dark layer of `conduction-new`. `conduction-new` itself MUST keep its cobalt bar.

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
