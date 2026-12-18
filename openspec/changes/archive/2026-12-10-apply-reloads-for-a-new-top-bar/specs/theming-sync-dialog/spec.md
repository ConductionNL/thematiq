## MODIFIED Requirements

### Requirement: Dialog User Actions
The dialog MUST provide Cancel and Update actions. Confirming MUST refresh the page's styles in place rather than reloading. When the dialog was offered for a set that changes the top bar's scripts, the page MUST reload once the dialog closes, whichever action closed it, and carry the theming result with the apply result (`token-set-apply-dialog` "The Page Reloads When The New Set Changes The Top Bar").

#### Scenario: User confirms update
- GIVEN the dialog is displayed for a set whose top bar scripts are the page's
- WHEN the admin clicks "Update theming"
- THEN `POST /settings/theming` SHALL be called with all differing theming values
- AND the page SHALL re-request core theming's `/apps/theming/theme/*.css` stylesheets (a new `v=`) so the synced primary, background and logo take effect on the current page
- AND the core Theming panel's fields on the same page SHALL show the synced values (via core's `data-admin-theming-setting-primary-color`, `-background-color`, `-preview-logo` hooks)
- AND a success notification SHALL be shown
- AND the page MUST NOT reload

#### Scenario: User confirms update for a set with another top bar
@e2e exclude Covered by Vitest in tests/vitest/admin-apply-top-bar-reload.spec.js ("waits for the theming offer: reloads with its result when confirmed" and "waits for the theming offer: reloads when it is cancelled").
- GIVEN the dialog is displayed after applying a set that changes the top bar's scripts
- WHEN the admin clicks "Update theming"
- THEN `POST /settings/theming` SHALL be called with all differing theming values
- AND the page MUST then reload, and after the reload show the apply result and the theming result

#### Scenario: User cancels update
- GIVEN the dialog is displayed
- WHEN the admin clicks "Cancel"
- THEN no theming values SHALL be changed
- AND the token set SHALL remain applied to the page (only Nextcloud theming is skipped)
- AND when the set changes the top bar's scripts, the page MUST then reload
