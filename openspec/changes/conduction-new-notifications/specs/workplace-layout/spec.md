## ADDED Requirements

### Requirement: The notifications panel is compact
Under conduction-new the notifications panel MUST be 408px wide with a 1px hairline, a 10px radius and a hex pointer under the bell, and its rows MUST show a 36 by 41 hex app icon, one sentence, and the time in monospace, with the message line that repeats the subject hidden and the whole row acting as the link.

#### Scenario: A row under the pointer
- GIVEN the notifications panel is open
- WHEN the pointer or keyboard focus enters a row
- THEN the row MUST turn cobalt-100 and a 28px dismiss cross MUST replace the time

### Requirement: The panel works on a phone and respects reduced motion
Under 720px the panel MUST be a full-width sheet without the pointer and with the dismiss cross always shown. Under `prefers-reduced-motion: reduce` it MUST NOT animate.

#### Scenario: Phone width
@e2e exclude covered by tests/vitest/conductionNewNotifications.spec.js::turns the panel into a sheet on a phone with the cross always there (vitest)
- GIVEN a viewport of 390px
- WHEN the panel opens
- THEN it MUST span the width with radius only on its bottom corners
