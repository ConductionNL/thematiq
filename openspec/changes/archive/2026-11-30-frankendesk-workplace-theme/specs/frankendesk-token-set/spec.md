# Delta for frankendesk-token-set

## ADDED Requirements

### Requirement: La Frankendesk wears its boards
The set's `layout` block MUST name the light workplace, the `hairline` header style, a 264px
navigation and the soft entry, and no brand stripe. Its `login` block MUST carry the board's copy in
Dutch and English, with the SSO label "Inloggen met je account" / "Sign in with your account", the
helper line "via Keycloak" and the six parts of the workplace. `css/token-overrides/frankendesk.css`
MUST draw the login card (440px, a 1px line, 4px corners, a light shadow, the dashed violet seam at
its top and as the divider, the SSO button violet and the password button outlined), the workplace
(ground #f4f4f8, flat white cards with hairlines, 4px navigation rows, grey counters, the seam above
the navigation's foot) and the dark mode of the SignInDark board (page #1c1c24, card #24242e, field
#2d2d39, links and focus #b4b1f7) in both dark scopes, starting at `:root` so it outranks the
generated dark file. Every text pair it introduces MUST reach 4.5:1 and every control edge 3:1. The
set MUST ship `img/logos/frankendesk-emblem-grey.svg` for the login watermark.

#### Scenario: The surfaces reach AA in light and dark
@e2e exclude Static resolution: tests/vitest/frankendeskWorkplace.spec.js measures every pair; rendered on a local Nextcloud 34 in both schemes
- GIVEN `css/token-overrides/frankendesk.css`
- WHEN its light values and its dark values are measured
- THEN every text pair MUST clear 4.5:1 and the field edge and the button outline 3:1
- AND both dark scopes MUST declare the same values
