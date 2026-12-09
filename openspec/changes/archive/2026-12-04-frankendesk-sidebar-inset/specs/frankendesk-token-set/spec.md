## ADDED Requirements

### Requirement: La Frankendesk navigation insets follow the Sidebar board
With the `frankendesk` set active, the navigation's create button and rows MUST stand 14px in from the panel's
sides, the create button 20px from the panel's top, and a caption's words 10px further in than the rows. The
seam above the navigation's foot MUST hang on the first block after the main list, never under the create
button. The rules MUST be in `css/token-overrides/frankendesk.css`.

#### Scenario: The seam sits above the foot
@e2e exclude Static file check: tests/vitest/frankendeskWorkplace.spec.js reads the sheet
- GIVEN `css/token-overrides/frankendesk.css`
- WHEN the seam rule is read
- THEN its selector MUST follow `.app-navigation__list` and MUST NOT follow `.app-navigation__body`

#### Scenario: Button, rows and captions are inset as the board
@e2e exclude Static file check: tests/vitest/frankendeskWorkplace.spec.js reads the sheet
- GIVEN `css/token-overrides/frankendesk.css`
- WHEN the inset rules are read
- THEN the create button wrapper MUST pad 20px 14px 14px, the lists 8px 14px with no gap, and a caption name 10px inline-start

#### Scenario: Other sets keep their navigation
@e2e exclude Static file check: the rules are only in the frankendesk override file
- GIVEN any set other than `frankendesk`
- WHEN an app with a navigation loads
- THEN its button, rows, captions and foot MUST look as before
