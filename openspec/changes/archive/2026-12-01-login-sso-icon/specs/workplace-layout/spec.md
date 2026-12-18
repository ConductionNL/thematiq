## ADDED Requirements

### Requirement: The SSO button may carry an icon from the login copy
A token set's `login` block (or the administrator's login copy) MAY carry `sso_icon`, one SVG path in a 24px box.
A value that is not one SVG path MUST be dropped. With exactly one alternative login, the login page MUST draw the
icon once, 18px, `aria-hidden`, before the button's words. Without the key the button MUST be drawn as before.

#### Scenario: The La Frankendesk set's shield
@e2e exclude Unit check: tests/vitest/loginCopy.spec.js and LoginCopyServiceTest
- GIVEN the `frankendesk` set with `sso_icon` set to the shield path
- WHEN the login page loads with one alternative login
- THEN the SSO button MUST show one icon before "Inloggen met je account"

#### Scenario: A value that is not a path is dropped
@e2e exclude Unit check: LoginCopyServiceTest::testSsoIconTakesOneSvgPathOnly
- GIVEN `sso_icon` set to `<svg onload="x">`
- WHEN the copy resolves
- THEN it MUST NOT carry `ssoIcon`
