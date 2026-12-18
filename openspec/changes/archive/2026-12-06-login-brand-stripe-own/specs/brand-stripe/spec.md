## ADDED Requirements

### Requirement: The login card may wear a stripe of its own
A set MAY name `--nldesign-login-brand-stripe-image` and `--nldesign-login-brand-stripe-height`.
While the stripe is on, the login card MUST draw that image at that height; without them it MUST
draw the bar's stripe exactly as before.

#### Scenario: A set names a login stripe
@e2e exclude Unit: vitest tests/vitest/workplaceLayout.spec.js (lets the login card wear a stripe of its own, the bar's stripe without one)
- GIVEN the `baarn` set with the stripe on
- WHEN the login page renders
- THEN the card's stripe MUST be gold, blue and gold in 6, 3 and 1, 5px high, and the top bar's
  stripe MUST stay 200px of gold and blue, 4px high

#### Scenario: A set names none
@e2e exclude Unit: vitest tests/vitest/workplaceLayout.spec.js (is one shared rule for the top bar and the login card, plus where each one sits)
- GIVEN a set without the two login tokens
- WHEN the login page renders
- THEN the card MUST wear the bar's stripe at the bar's height
