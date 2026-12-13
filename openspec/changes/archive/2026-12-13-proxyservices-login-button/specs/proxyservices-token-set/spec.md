## ADDED Requirements

### Requirement: The Sign-In Button Is The Orange With Black On It
With the proxyservices set active, the login page's sign-in button MUST be #fa3200 with #000000 text (5.52:1) in the
light and both dark scopes, and MUST turn #ffffff with #000000 text under the pointer. Nextcloud's primary buttons
outside the login page MUST keep the set's primary colour, Proxy black #1e1e1e.

#### Scenario: The login page
- GIVEN the proxyservices set
- WHEN the Nextcloud login page is open
- THEN the sign-in button MUST be #fa3200 with black text
- AND under the pointer it MUST be white with black text

#### Scenario: A primary button in an app
- GIVEN the proxyservices set
- WHEN an app page with a primary button is open
- THEN that button MUST keep the set's primary colour #1e1e1e
