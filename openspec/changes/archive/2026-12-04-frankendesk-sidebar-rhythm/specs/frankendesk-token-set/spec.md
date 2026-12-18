## ADDED Requirements

### Requirement: La Frankendesk navigation spacing follows the Sidebar board
With the `frankendesk` set active, navigation rows MUST be 2px apart and a group caption MUST sit 22px under
the group above it, except a caption that opens the list. The seam above the navigation's foot MUST be a 2px
dashed line in `--frankendesk-workplace-nav-seam` (the violet at 35% in the light scheme), 12px clear above and
under it and 10px in from the rows' sides. The rules MUST be in `css/token-overrides/frankendesk.css`.

#### Scenario: Rows and captions are spaced as the board
@e2e exclude Static file check: tests/vitest/frankendeskWorkplace.spec.js reads the sheet
- GIVEN `css/token-overrides/frankendesk.css`
- WHEN the navigation spacing rules are read
- THEN a row after a row MUST have a 2px top margin and a caption a 22px top margin

#### Scenario: The foot seam is inset as the board
@e2e exclude Static file check: tests/vitest/frankendeskWorkplace.spec.js reads the sheet
- GIVEN `css/token-overrides/frankendesk.css`
- WHEN the seam rule is read
- THEN it MUST have margin 12px 10px and a 2px dashed top border in `--frankendesk-workplace-nav-seam`

#### Scenario: Other sets keep their navigation
@e2e exclude Static file check: the rules are only in the frankendesk override file
- GIVEN any set other than `frankendesk`
- WHEN an app with a navigation loads
- THEN its rows, captions and foot MUST look as before
