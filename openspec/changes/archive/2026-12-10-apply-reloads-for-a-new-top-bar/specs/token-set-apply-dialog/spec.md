## ADDED Requirements

### Requirement: The Page Reloads When The New Set Changes The Top Bar
When the admin panel puts a set on the page (Apply, Preview, Discard preview, saving edits as a new theme, deleting the active set), it MUST compare the set's `topBarScripts` from its stylesheet manifest with the thematiq scripts on the page. When a group is on the page and the set does not load it, or the set loads a group the page does not have, the panel MUST NOT swap the stylesheets; it MUST reload the page instead, because a swap can neither load those scripts nor take away what they built. Before the reload, a pending Nextcloud theming offer MUST be shown first, and the result MUST be kept and shown once after the reload, followed by "The page reloaded to show the new top bar." Unsaved work is an edited token editor row, a new group-theming row, Layout choices waiting for Save, or a field the admin changed in a card with its own Save button (Custom CSS, email theming, the documents footer, the AI assistant mark, scheduled switches, group and app theming, the brand form, the Upload tab) that was not saved since: by that button, or for the Upload tab by a stored upload. A field that saves as it changes is not unsaved work, and neither is a value the page itself filled in on load. When the page holds unsaved work and the action reloads, the panel MUST say so before anything is saved or started: the apply dialog in its warnings, and Preview, Discard preview, deleting the active set and an apply without the dialog in a "Reload the page?" question. Cancel MUST leave the page and the server as they were; for an apply it MUST put the dropdown back. Two sets whose groups are the same on the page MUST still be swapped in place.

#### Scenario: Leaving the workplace top bar
@e2e exclude Covered by Vitest in tests/vitest/admin-apply-top-bar-reload.spec.js ("says the page reloads, then reloads at once with the result carried over"); the reload is stubbed at window.location.
- GIVEN the page was rendered with `conduction-new`, which has the workplace top bar
- WHEN the admin applies `nextcloud`
- THEN the page MUST reload without swapping the stylesheets
- AND after the reload the page MUST show "Applied. The page reloaded to show the new top bar."

#### Scenario: Arriving at the workplace top bar
@e2e exclude Covered by Vitest in tests/vitest/admin-apply-top-bar-reload.spec.js ("reloads when arriving at the workplace top bar").
- GIVEN the page was rendered with a set without the workplace top bar
- WHEN the admin applies a set that has it
- THEN the page MUST reload

#### Scenario: The same top bar swaps in place
@e2e exclude Covered by Vitest in tests/vitest/admin-apply-top-bar-reload.spec.js ("applies in place between two sets with the same top bar") and tests/vitest/layerSwapTopBar.spec.js.
- GIVEN the page and the new set both load the light layout's and the workplace header's scripts
- WHEN the admin applies the new set
- THEN the stylesheets MUST be swapped and the page MUST NOT reload

#### Scenario: The theming offer comes before the reload
@e2e exclude Covered by Vitest in tests/vitest/admin-apply-top-bar-reload.spec.js ("runs the ticked theming sync before the reload, and carries its result" and the "waits for the theming offer" cases).
- GIVEN the new set has another top bar and carries theming that differs from Nextcloud's
- WHEN the admin applies it
- THEN the theming-sync dialog MUST open first
- AND the page MUST reload once that dialog closes, carrying the theming result with the apply result

#### Scenario: The apply dialog warns about unsaved work
@e2e exclude Covered by Vitest in tests/vitest/admin-apply-top-bar-reload.spec.js ("says in the apply dialog that unsaved work is lost, and Apply reloads at once" and "leaves the warning out when the top bar stays").
- GIVEN the Layout panel holds choices waiting for Save
- WHEN the admin picks a set with another top bar and the apply dialog opens
- THEN the dialog MUST say "Changes on this page that are not saved yet are lost when it reloads."
- AND Apply MUST reload without asking again

#### Scenario: Unsaved work is asked about before anything is saved
@e2e exclude Covered by Vitest in tests/vitest/admin-apply-top-bar-reload.spec.js ("asks before saving anything, and applies and reloads on Reload now" and "on Cancel saves nothing and puts the dropdown back").
- GIVEN the Layout panel holds choices waiting for Save
- WHEN the admin picks a set with another top bar whose values match the page, so no apply dialog opens
- THEN the panel MUST ask "Reload the page?" before `POST /settings/tokenset`
- AND "Reload now" MUST apply the set and reload
- AND Cancel MUST save nothing and put the dropdown back on the set the page has

#### Scenario: Typed Custom CSS counts until it is saved
@e2e exclude Covered by Vitest in tests/vitest/admin-apply-top-bar-reload.spec.js ("counts typed Custom CSS until its Save is pressed").
- GIVEN the admin typed in the Custom CSS field
- WHEN they apply a set with another top bar
- THEN the panel MUST ask first
- AND once they pressed "Save custom CSS", the same apply MUST reload without asking

#### Scenario: A card the page filled on load is not unsaved work
@e2e exclude Covered by Vitest in tests/vitest/admin-apply-top-bar-reload.spec.js ("does not count the Custom CSS card that the page filled on load").
- GIVEN the page filled the Custom CSS card from the server on load and the admin changed nothing
- WHEN they apply a set with another top bar
- THEN the page MUST reload without asking

#### Scenario: The Upload tab counts until its set is stored
@e2e exclude Covered by Vitest in tests/vitest/admin-apply-top-bar-reload.spec.js ("stops counting the Upload tab once its set is stored").
- GIVEN the admin typed a name and pasted a theme on the Upload tab
- WHEN Convert stored the set and they apply a set with another top bar
- THEN the page MUST reload without asking

## MODIFIED Requirements

### Requirement: Token Set Applied Together With Overrides
Clicking **Apply** MUST write the checked token values to `custom-overrides.css`, save the selected token set as the new active base layer, apply that set to the current page, and then offer the theming sync. It MUST NOT ask the admin to reload, except when the new set changes the top bar's scripts; then the dialog's lead MUST end "This house style has a different top bar, so the page reloads to show it." and the page MUST reload as "The Page Reloads When The New Set Changes The Top Bar" describes.

#### Scenario: Active token set in config after apply
- GIVEN the admin was on rijkshuisstijl and applied values from utrecht
- WHEN the apply dialog completes
- THEN the app config `token_set` value MUST be updated to "utrecht"
- AND the selected values from utrecht MUST be in `custom-overrides.css` as explicit overrides
- AND the token-set dropdown MUST reflect "utrecht" as the active selection

#### Scenario: The set is on the page when the dialog closes
- GIVEN the apply dialog is confirmed for `utrecht`, whose top bar scripts are the page's
- WHEN the dialog closes
- THEN the page MUST carry `utrecht`'s stylesheet run (its token file, logo style, element overrides, dark variant, and the design-system files when coming from stock), obtained from `GET /settings/tokenset-stylesheets/utrecht`
- AND the previous set's run MUST be gone
- AND the `custom-overrides.css` link MUST have been re-requested so the just-written overrides apply
- AND the inline variables the dialog's live preview wrote on `<html>` MUST have been removed, so the real stylesheets decide

#### Scenario: The dialog says the page reloads for another top bar
@e2e exclude Covered by Vitest in tests/vitest/admin-apply-top-bar-reload.spec.js ("says the page reloads, then reloads at once with the result carried over").
- GIVEN the page has the workplace top bar and the admin picks `nextcloud`
- WHEN the apply dialog opens
- THEN its lead MUST end "This house style has a different top bar, so the page reloads to show it."
- AND with unsaved work on the page its warnings MUST say "Changes on this page that are not saved yet are lost when it reloads."
- AND on confirm the inline preview MUST stay on `<html>` until the reload, so the page does not flash back to the old set

#### Scenario: Theming sync follows
- GIVEN the applied set carries a `theming` object
- WHEN the apply dialog has completed
- THEN the theming-sync dialog MUST open (theming-sync-dialog spec)

#### Scenario: Publish mode
- GIVEN the dialog was opened from Publish for an active preview
- WHEN it is confirmed
- THEN `POST /settings/preview/publish` MUST be called instead of `POST /settings/tokenset`
- AND the page MUST be left carrying the published set and no preview state
- AND the theming-sync dialog MUST follow as above

#### Scenario: Module absent
- GIVEN `js/lib/layerSwap.js` did not load
- WHEN the dialog is confirmed
- THEN the overrides and the set MUST still be saved
- AND the notification MUST fall back to asking for a reload, never claim the page was updated
