---
status: done
---

# Token-Set Apply Dialog Specification

## Purpose
Defines the modal dialog shown when an admin selects a new NL Design token set. The dialog shows which Nextcloud CSS variable values would change (resolved current value vs the value from the new token set), lets the admin check or uncheck individual changes, and writes only the checked values to `custom-overrides.css`. The NL Design token set CSS file itself is never applied directly.

## Requirements

### Requirement: Dialog Trigger
Selecting a different NL Design token set from the selector MUST open the apply dialog instead of immediately switching themes.

#### Scenario: Admin selects a new token set
- GIVEN the current token set is "rijkshuisstijl"
- WHEN the admin selects "utrecht" from the token-set dropdown
- THEN the apply dialog MUST open before any CSS change takes effect
- AND the dropdown MUST NOT visually change to "utrecht" until the admin confirms or cancels

#### Scenario: Admin selects the same token set that is already active
@e2e exclude covered by tests/vitest/tokenSetApplyDialog.spec.js::opens no dialog when the new set changes no value the page shows (vitest; a browser fires no change event for the option already selected)
- GIVEN the current token set is "utrecht"
- WHEN the admin selects "utrecht" again
- THEN the apply dialog MUST NOT open
- AND no change MUST occur

### Requirement: Resolved Value Comparison
The dialog MUST compare the resolved current values — what the browser is actually rendering — against the values the new token set would contribute. Only tokens where the values differ MUST be shown.

#### Scenario: Dialog shows only changed tokens
@e2e exclude covered by tests/vitest/tokenSetApplyDialog.spec.js::opens on another set and shows only the values that differ from what the page resolves (vitest)
- GIVEN switching from rijkshuisstijl to utrecht would change 8 out of 44 tokens
- WHEN the apply dialog opens
- THEN exactly 8 token rows MUST be shown
- AND the 36 unchanged tokens MUST NOT appear in the dialog

#### Scenario: Current value is from custom-overrides.css
@e2e exclude covered by tests/vitest/admin-apply-dialog-writes.spec.js::shows the value the page resolves today in the current column, beside the new set's value (vitest)
- GIVEN `custom-overrides.css` sets `--color-primary: #AA0000`
- AND the new token set (utrecht) would contribute `--color-primary: #CC0000` (via the --nldesign-* mapping chain)
- WHEN the dialog opens
- THEN the current column MUST show `#AA0000` (the actual resolved value)
- AND the new column MUST show `#CC0000`

#### Scenario: Resolved value is obtained from CSS custom property API
@e2e exclude an implementation detail (which browser API reads the value), not an outcome a page shows; the value itself is covered by the dialog scenarios above.
- GIVEN the admin has the settings page open
- WHEN the dialog opens
- THEN the "current" values MUST be read using `getComputedStyle(document.documentElement).getPropertyValue('--color-X')`
- AND NOT from `custom-overrides.css` or any server-side source

### Requirement: Checkbox Selection
Every token row in the dialog MUST have a checkbox. All checkboxes MUST be checked by default. The admin can uncheck rows they do not want to apply.

#### Scenario: All changes selected by default
@e2e exclude covered by tests/vitest/tokenSetApplyDialog.spec.js::ticks every value at first and previews each one inline on the page (vitest)
- GIVEN the dialog opens with 8 changed tokens
- WHEN the dialog first renders
- THEN all 8 checkboxes MUST be checked

#### Scenario: Admin unchecks a row
@e2e exclude covered by tests/vitest/tokenSetApplyDialog.spec.js::puts an unticked value back to what the page showed, and leaves it out of the write (vitest)
- GIVEN the dialog is open
- WHEN the admin unchecks the row for `--color-primary`
- THEN `--color-primary` MUST be excluded from the values written to `custom-overrides.css`
- AND the browser preview MUST NOT change for `--color-primary` (it keeps its current value)

#### Scenario: Select all / Deselect all
@e2e exclude covered by tests/vitest/tokenSetApplyDialog.spec.js::ticks every value again with Select all after Select none (vitest)
- GIVEN the dialog is open with multiple rows
- WHEN the admin clicks a "Select all" or "Deselect all" toggle
- THEN all checkboxes MUST be set to checked or unchecked respectively

### Requirement: Live Preview in Dialog
Checked rows MUST update the live page preview immediately as the admin checks and unchecks them, so they can see the effect before confirming.

#### Scenario: Admin checks a row
@e2e exclude covered by tests/vitest/tokenSetApplyDialog.spec.js::ticks every value at first and previews each one inline on the page (vitest)
- GIVEN the dialog is open and `--color-primary` row is checked
- WHEN the admin previews the effect
- THEN the page behind the dialog MUST show `--color-primary` in the new token-set color
- AND this preview MUST be applied via inline style injection, not by writing `custom-overrides.css`

#### Scenario: Admin unchecks a row (live Preview in Dialog)
@e2e exclude covered by tests/vitest/tokenSetApplyDialog.spec.js::puts an unticked value back to what the page showed, and leaves it out of the write (vitest)
- GIVEN `--color-primary` was previewing the new value
- WHEN the admin unchecks the `--color-primary` row
- THEN the live preview MUST revert `--color-primary` to its current resolved value

#### Scenario: Dialog closed with Cancel
@e2e exclude covered by tests/vitest/tokenSetApplyDialog.spec.js::on Cancel drops the preview, writes nothing and puts the dropdown back (vitest)
- GIVEN the dialog is open with some checked rows and live preview applied
- WHEN the admin clicks Cancel
- THEN ALL preview style injections MUST be removed
- AND the page MUST return to its previous appearance
- AND `custom-overrides.css` MUST remain unchanged
- AND the token-set dropdown MUST remain on its previous value

### Requirement: Apply Action
Clicking **Apply** MUST write only the checked token values to `custom-overrides.css` and close the dialog.

#### Scenario: Admin applies selected changes
@e2e exclude covered by tests/vitest/admin-apply-dialog-writes.spec.js::writes only the ticked values, merged over the saved overrides, and closes (vitest)
- GIVEN 8 tokens are shown and 6 are checked
- WHEN the admin clicks Apply
- THEN a POST to `/api/overrides` MUST be made with the 6 checked token/value pairs merged with any existing `custom-overrides.css` entries
- AND the server MUST write the merged result to `custom-overrides.css`
- AND the dialog MUST close
- AND the token editor forms MUST reflect the newly written values

#### Scenario: Applied values appear in editor forms
@e2e exclude covered by tests/vitest/admin-token-editor.spec.js::shows each applied value in its editor row, marked as customised, once the dialog closes (vitest)
- GIVEN the admin applied values from the utrecht token set
- WHEN the token editor tabs are viewed after the dialog closes
- THEN each applied token MUST show the new value in its input
- AND each applied token MUST show the "customized" indicator

#### Scenario: Apply merges with existing custom overrides
@e2e exclude covered by tests/vitest/admin-apply-dialog-writes.spec.js::keeps every saved override when it adds the ticked ones (vitest)
- GIVEN `custom-overrides.css` already contains `--color-error: #b30000`
- AND the apply dialog writes `--color-primary: #CC0000`
- WHEN the backend writes the new `custom-overrides.css`
- THEN the file MUST contain BOTH `--color-error: #b30000` AND `--color-primary: #CC0000`
- AND no pre-existing custom override MUST be lost

### Requirement: Token Set Applied Together With Overrides
Clicking **Apply** MUST write the checked token values to `custom-overrides.css`, save the selected token set as the new active base layer, apply that set to the current page, and then offer the theming sync. It MUST NOT ask the admin to reload, except when the new set changes the top bar's scripts; then the dialog's lead MUST end "This house style has a different top bar, so the page reloads to show it." and the page MUST reload as "The Page Reloads When The New Set Changes The Top Bar" describes.

#### Scenario: Active token set in config after apply
@e2e exclude covered by tests/vitest/admin-apply-dialog-writes.spec.js::makes the chosen set the active one after the overrides are written (vitest)
- GIVEN the admin was on rijkshuisstijl and applied values from utrecht
- WHEN the apply dialog completes
- THEN the app config `token_set` value MUST be updated to "utrecht"
- AND the selected values from utrecht MUST be in `custom-overrides.css` as explicit overrides
- AND the token-set dropdown MUST reflect "utrecht" as the active selection

#### Scenario: The set is on the page when the dialog closes
@e2e exclude covered by tests/vitest/admin-apply-dialog-writes.spec.js::leaves the new set on the page: its run read, the overrides link fetched again, no inline values (vitest)
- GIVEN the apply dialog is confirmed for `utrecht`, whose top bar scripts are the page's
- WHEN the dialog closes
- THEN the page MUST carry `utrecht`'s stylesheet run (its token file, logo style, element overrides, dark variant, and the design-system files when coming from stock), obtained from `GET /settings/tokenset-stylesheets/utrecht`
- AND the previous set's run MUST be gone
- AND the `custom-overrides.css` link MUST have been re-requested so the just-written overrides apply
- AND the inline variables the dialog's live preview wrote on `<html>` MUST have been removed, so the real stylesheets decide

#### Scenario: The dialog says the page reloads for another top bar
@e2e exclude covered by tests/vitest/admin-apply-top-bar-reload.spec.js::says the page reloads, then reloads at once with the result carried over and ::says in the apply dialog that unsaved work is lost, and Apply reloads at once (vitest)
- GIVEN the page has the workplace top bar and the admin picks `nextcloud`
- WHEN the apply dialog opens
- THEN its lead MUST end "This house style has a different top bar, so the page reloads to show it."
- AND with unsaved work on the page its warnings MUST say "Changes on this page that are not saved yet are lost when it reloads."
- AND on confirm the inline preview MUST stay on `<html>` until the reload, so the page does not flash back to the old set

#### Scenario: Theming sync follows
@e2e exclude proven by tests/vitest/admin-apply-top-bar-reload.spec.js (vitest, 'runs the theming sync from the apply confirm itself'), which drives admin.js's apply dialog and asserts the sync request follows the set's save with no second dialog.
- GIVEN the applied set carries a `theming` object that differs from Nextcloud's theming
- WHEN the apply dialog is confirmed with its theming section ticked (the default)
- THEN the theming sync MUST follow from that confirm, without a second dialog
  (theming-sync-dialog spec, "The Sync Rides On The Apply Confirm")

#### Scenario: Publish mode
@e2e exclude covered by tests/vitest/admin-apply-dialog-writes.spec.js::in publish mode promotes the preview instead of setting the set, and ends the preview on the page (vitest)
- GIVEN the dialog was opened from Publish for an active preview
- WHEN it is confirmed
- THEN `POST /settings/preview/publish` MUST be called instead of `POST /settings/tokenset`
- AND the page MUST be left carrying the published set and no preview state
- AND the theming-sync dialog MUST follow as above

#### Scenario: Module absent
@e2e exclude covered by tests/vitest/admin-apply-dialog-writes.spec.js::without layerSwap.js, still saves the values and the set and asks for a reload instead of claiming the page changed (vitest)
- GIVEN `js/lib/layerSwap.js` did not load
- WHEN the dialog is confirmed
- THEN the overrides and the set MUST still be saved
- AND the notification MUST fall back to asking for a reload, never claim the page was updated

### Requirement: The Page Reloads When The New Set Changes The Top Bar
When the admin panel puts a set on the page (Apply, Preview, Discard preview, saving edits as a new theme, deleting the active set), it MUST compare the set's `topBarScripts` from its stylesheet manifest with the thematiq scripts on the page. When a group is on the page and the set does not load it, or the set loads a group the page does not have, the panel MUST NOT swap the stylesheets; it MUST reload the page instead, because a swap can neither load those scripts nor take away what they built. Before the reload, a pending Nextcloud theming offer MUST be shown first, and the result MUST be kept and shown once after the reload, followed by "The page reloaded to show the new top bar." Unsaved work is an edited token editor row, a new group-theming row, Layout choices waiting for Save, or a field the admin changed in a card with its own Save button (Custom CSS, email theming, the documents footer, the AI assistant mark, scheduled switches, group and app theming, the brand form, the Upload tab) that was not saved since: by that button, or for the Upload tab by a stored upload. A field that saves as it changes is not unsaved work, and neither is a value the page itself filled in on load. When the page holds unsaved work and the action reloads, the panel MUST say so before anything is saved or started: the apply dialog in its warnings, and Preview, Discard preview, deleting the active set and an apply without the dialog in a "Reload the page?" question. Cancel MUST leave the page and the server as they were; for an apply it MUST put the dropdown back. Two sets whose groups are the same on the page MUST still be swapped in place.

#### Scenario: Leaving the workplace top bar
@e2e exclude covered by tests/vitest/admin-apply-top-bar-reload.spec.js::says the page reloads, then reloads at once with the result carried over and ::shows the carried message on the next load, once (vitest)
- GIVEN the page was rendered with `conduction-new`, which has the workplace top bar
- WHEN the admin applies `nextcloud`
- THEN the page MUST reload without swapping the stylesheets
- AND after the reload the page MUST show "Applied. The page reloaded to show the new top bar."

#### Scenario: Arriving at the workplace top bar
@e2e exclude covered by tests/vitest/admin-apply-top-bar-reload.spec.js::reloads when arriving at the workplace top bar (vitest)
- GIVEN the page was rendered with a set without the workplace top bar
- WHEN the admin applies a set that has it
- THEN the page MUST reload

#### Scenario: The same top bar swaps in place
@e2e exclude covered by tests/vitest/admin-apply-top-bar-reload.spec.js::applies in place between two sets with the same top bar (vitest)
- GIVEN the page and the new set both load the light layout's and the workplace header's scripts
- WHEN the admin applies the new set
- THEN the stylesheets MUST be swapped and the page MUST NOT reload

#### Scenario: The theming offer comes before the reload
@e2e exclude covered by tests/vitest/admin-apply-top-bar-reload.spec.js::runs the ticked theming sync before the reload, and carries its result (vitest)
- GIVEN the new set has another top bar and carries theming that differs from Nextcloud's
- WHEN the admin applies it
- THEN the theming-sync dialog MUST open first
- AND the page MUST reload once that dialog closes, carrying the theming result with the apply result

#### Scenario: The apply dialog warns about unsaved work
@e2e exclude covered by tests/vitest/admin-apply-top-bar-reload.spec.js::says in the apply dialog that unsaved work is lost, and Apply reloads at once (vitest)
- GIVEN the Layout panel holds choices waiting for Save
- WHEN the admin picks a set with another top bar and the apply dialog opens
- THEN the dialog MUST say "Changes on this page that are not saved yet are lost when it reloads."
- AND Apply MUST reload without asking again

#### Scenario: Unsaved work is asked about before anything is saved
@e2e exclude covered by tests/vitest/admin-apply-top-bar-reload.spec.js::asks before saving anything, and applies and reloads on Reload now and ::on Cancel saves nothing and puts the dropdown back (vitest)
- GIVEN the Layout panel holds choices waiting for Save
- WHEN the admin picks a set with another top bar whose values match the page, so no apply dialog opens
- THEN the panel MUST ask "Reload the page?" before `POST /settings/tokenset`
- AND "Reload now" MUST apply the set and reload
- AND Cancel MUST save nothing and put the dropdown back on the set the page has

#### Scenario: Typed Custom CSS counts until it is saved
@e2e exclude covered by tests/vitest/admin-apply-top-bar-reload.spec.js::counts typed Custom CSS until its Save is pressed (vitest)
- GIVEN the admin typed in the Custom CSS field
- WHEN they apply a set with another top bar
- THEN the panel MUST ask first
- AND once they pressed "Save custom CSS", the same apply MUST reload without asking

#### Scenario: A card the page filled on load is not unsaved work
@e2e exclude covered by tests/vitest/admin-apply-top-bar-reload.spec.js::does not count the Custom CSS card that the page filled on load (vitest)
- GIVEN the page filled the Custom CSS card from the server on load and the admin changed nothing
- WHEN they apply a set with another top bar
- THEN the page MUST reload without asking

#### Scenario: The Upload tab counts until its set is stored
@e2e exclude covered by tests/vitest/admin-apply-top-bar-reload.spec.js::stops counting the Upload tab once its set is stored (vitest)
- GIVEN the admin typed a name and pasted a theme on the Upload tab
- WHEN Convert stored the set and they apply a set with another top bar
- THEN the page MUST reload without asking
