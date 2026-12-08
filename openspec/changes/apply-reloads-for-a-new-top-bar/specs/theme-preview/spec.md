## MODIFIED Requirements

### Requirement: Start And Discard Apply On The Settings Page
On the settings page, starting a preview MUST apply the previewed set's stylesheets to the page and show the preview panel; discarding MUST apply the instance-wide set's stylesheets and hide the panel. Neither MUST reload, except when the set that comes onto the page changes the top bar's scripts; then the page MUST reload as `token-set-apply-dialog` "The Page Reloads When The New Set Changes The Top Bar" describes, with "Previewing in your session only." or "Preview discarded." as the result. Other pages keep the server-rendered banner, which reads the session state on their next load.

#### Scenario: Start
- GIVEN `zwolle` is selected and `rijkshuisstijl` is active, and both have the same top bar scripts
- WHEN the admin clicks "Preview in my session" and `POST /settings/preview` answers `ok`
- THEN the page MUST swap to `zwolle`'s stylesheet run
- AND the preview panel MUST become visible, naming `zwolle`
- AND `token_set` MUST still be `rijkshuisstijl`

#### Scenario: Start with another top bar
@e2e exclude Covered by Vitest in tests/vitest/admin-apply-top-bar-reload.spec.js ("reloads when the previewed set has another top bar").
- GIVEN the page has the workplace top bar and `nextcloud` is selected
- WHEN the admin clicks "Preview in my session" and `POST /settings/preview` answers `ok`
- THEN the page MUST reload
- AND after the reload the page MUST show "Previewing in your session only. The page reloaded to show the new top bar."

#### Scenario: Discard
- GIVEN a preview is active on the page, and the instance-wide set has the same top bar scripts
- WHEN the admin clicks Discard and `DELETE /settings/preview` returns
- THEN the page MUST swap back to the instance-wide set's run
- AND the panel MUST hide and the dropdown MUST show the instance-wide set

#### Scenario: Discard with another top bar
@e2e exclude Covered by Vitest in tests/vitest/admin-apply-top-bar-reload.spec.js ("reloads when discarding brings back another top bar").
- GIVEN the previewed set has the workplace top bar and the instance-wide set does not
- WHEN the admin clicks Discard and `DELETE /settings/preview` returns
- THEN the page MUST reload
- AND after the reload the page MUST show "Preview discarded. The page reloaded to show the new top bar."

#### Scenario: Module absent
- GIVEN `js/lib/layerSwap.js` did not load
- WHEN a preview is started or discarded
- THEN the page MUST fall back to reloading, as before
