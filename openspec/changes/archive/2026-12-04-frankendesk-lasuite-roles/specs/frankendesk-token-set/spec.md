## ADDED Requirements

### Requirement: La Frankendesk follows La Suite's contextual roles
With the `frankendesk` set active, muted text MUST be #69697d in the light scheme, navigation counters MUST be 22px pills, the data grid head MUST be 12px medium in the text colour without a fill, every focused link, button and field MUST show La Suite's ring instead of an outline, and the dark scheme MUST use the surfaces of board SignInDark.

#### Scenario: The light roles follow the boards
@e2e exclude Static file check: tests/vitest/frankendeskWorkplace.spec.js reads the sheet
- GIVEN `css/token-overrides/frankendesk.css`
- WHEN its light workplace variables and its counter, table head and focus rules are read
- THEN muted and subtle MUST be #69697d, the counter 22px high with an 11px radius, the head 12px/500 with a transparent fill, and the focus rule `outline: none` with the two-step ring

#### Scenario: The dark scheme follows board SignInDark
@e2e exclude Static file check: tests/vitest/frankendeskWorkplace.spec.js reads the sheet
- GIVEN the dark scopes of `css/token-overrides/frankendesk.css`
- WHEN the workplace variables are read
- THEN ground MUST be #1b1b23, card #25252f, field #2f303d, line #3a3a4c, link #bec5f0 and muted #a9a9bf

#### Scenario: Other sets keep their look
@e2e exclude Static file check: every rule is in the frankendesk override file
- GIVEN any set other than `frankendesk`
- WHEN a page loads
- THEN its counters, table head, focus and colours MUST look as before
