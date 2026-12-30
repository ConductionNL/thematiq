## MODIFIED Requirements

### Requirement: The light workplace draws the login card of the board
With exactly one alternative login that is a single sign-on, the script MUST label it with the SSO label. The registration app's button (class `register-button`, or a link into `/apps/registration`) is a sign-up, not a single sign-on: it MUST keep its own label and place, and a page whose only alternative login is registration MUST get no SSO label, no move above the form and no divider.

#### Scenario: Registration is not an SSO button
@e2e exclude covered by tests/vitest/loginCopy.spec.js (vitest)
- GIVEN a login page whose only alternative login is the registration app
- WHEN it renders
- THEN no button MUST read "Inloggen met uw gemeenteaccount" and registration MUST keep its own label and place

#### Scenario: Only the real SSO button gets the label
@e2e exclude covered by tests/vitest/loginCopy.spec.js (vitest)
- GIVEN a login page with a single sign-on provider and the registration app as alternative logins
- WHEN it renders
- THEN only the provider's button MUST read "Inloggen met uw gemeenteaccount", before the form and followed by "of"
