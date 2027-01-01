# theme-preview Specification

## Purpose
Trying a house style in your own session before everyone gets it: the preview is stored per user and seen by nobody else, a banner says it is a preview, and the preview is published through the usual instance-wide dialogs or discarded.

## Requirements

### Requirement: Per-User Preview State

The app MUST store theme preview state exclusively as IConfig **user** values for the previewing
admin — key `preview_token_set` (a token set id) and key `preview_expires_at` (unix timestamp) —
and MUST NOT store any preview state in app-level (instance-wide) configuration. Starting a
preview MUST set `preview_expires_at` to 24 hours from the start time. A preview MUST be managed
by a dedicated `ThemePreviewService` exposing start, get-active, clear, and publish operations;
starting a preview MUST validate the token set id via `TokenSetService::isValidTokenSet()` and
reject invalid ids.

#### Scenario: Starting a preview writes only user values
@e2e exclude covered by tests/Unit/Service/ThemePreviewServiceTest.php::testStartPreviewWritesBothUserValuesWithExpiry and ::testStartPreviewLeavesTheInstanceWideSetAndOtherUsersAlone (phpunit)

- GIVEN an admin with uid `admin` and active instance-wide token set `rijkshuisstijl`
- WHEN the admin starts a preview of `amsterdam`
- THEN the user values `preview_token_set = "amsterdam"` and `preview_expires_at ≈ now + 86400`
  MUST be written for uid `admin`
- AND the app value `token_set` MUST remain `rijkshuisstijl` unchanged

#### Scenario: Invalid token set id is rejected
@e2e exclude covered by tests/Unit/Service/ThemePreviewServiceTest.php::testStartPreviewRejectsInvalidId and tests/Unit/Controller/PreviewControllerTest.php::testStartReturns400ForInvalidId (phpunit)

- GIVEN a preview start request for id `does-not-exist`
- WHEN `ThemePreviewService::startPreview()` validates the id
- THEN the request MUST fail (HTTP 400 at the controller) and no user values MUST be written

#### Scenario: Preview auto-expires after 24 hours
@e2e exclude covered by tests/Unit/Service/ThemePreviewServiceTest.php::testResolveEffectiveTokenSetFallsBackWhenExpired (phpunit)

- GIVEN a user value `preview_expires_at` in the past
- WHEN the active preview is resolved for that user
- THEN the preview MUST be treated as inactive (the active instance-wide set renders)
- AND the stale user values MAY be deleted lazily outside the boot path — the app MUST NOT add a
  background job for expiry

### Requirement: Preview Isolation

A theme preview MUST be visible ONLY in the previewing admin's own session. The CSS injection
layer — defined as the code path that resolves the active `token_set` and emits the
`Util::addStyle()` cascade, currently `Application::injectThemeCSS()` and, if change
`render-event-injection` lands, its render-event listener — MUST resolve an *effective* token
set per request: the requesting user's `preview_token_set` user value substitutes the active set
only when ALL hold: a user session exists, the user is currently an admin
(`IGroupManager::isAdmin()` re-checked at render time), `preview_expires_at` is in the future,
and the id still validates. Only the token set is substituted; custom overrides, hide-slogan,
menu-labels, and the per-app exclusion guard MUST keep their active behaviour. Any resolution
failure (no session, CLI/occ, cron, exception) MUST fall back to the active set.

#### Scenario: Non-admin users are never affected
@e2e exclude covered in part by tests/Unit/Service/ThemePreviewServiceTest.php::testAnAdminsPreviewDoesNotReachAnotherUser and tests/Unit/Service/ThemePreviewBannerServiceTest.php::testInactivePreviewEmitsNothing (phpunit): another user resolves the instance-wide set and gets no banner payload. Not asserted: the rendered pages of a second user

- GIVEN an admin is actively previewing `amsterdam`
- AND a second, non-admin user browses the instance
- WHEN the second user's pages render
- THEN they MUST be styled with the active instance-wide token set
- AND no preview banner markup, script, or style MUST be present in their pages

#### Scenario: Previewing admin sees the previewed set on real pages
@e2e exclude covered in part by tests/Unit/Service/ThemePreviewServiceTest.php::testResolveEffectiveTokenSetReturnsPreviewedSetWhenAllValid (phpunit): the previewing admin resolves the previewed set. Not asserted: the stylesheets loaded on a real page and that custom overrides load last

- GIVEN an admin has an active, non-expired preview of `amsterdam`
- WHEN that admin loads any themed page (Files, Dashboard, the settings area)
- THEN the injection layer MUST load `amsterdam`'s design-system stylesheets, token stylesheet,
  and contrast fixes exactly as if `amsterdam` were the active set
- AND custom overrides MUST still load last, unchanged

#### Scenario: Demoted user's preview value is ignored
@e2e exclude covered by tests/Unit/Service/ThemePreviewServiceTest.php::testResolveEffectiveTokenSetFallsBackWhenUserIsNotAdmin (phpunit)

- GIVEN a user holds preview user values but is no longer a member of the admin group
- WHEN their pages render
- THEN the active instance-wide set MUST render (the render-time admin check fails closed for
  preview, open for normal theming)

#### Scenario: Preview resolution never breaks boot
@e2e exclude covered by tests/Unit/Service/ThemePreviewServiceTest.php::testResolveEffectiveTokenSetFallsBackWhenUserSessionThrows (phpunit)

- GIVEN preview resolution throws (e.g. no user session in occ/cron context)
- WHEN the injection layer runs
- THEN it MUST fall back to the active token set and complete injection normally

### Requirement: Preview Banner

While a preview is active for the requesting user, every themed page MUST show a persistent
banner identifying the preview. The banner MUST be delivered by vanilla JS
(`js/preview-banner.js`) and CSS (`css/preview-banner.css`) with no build step, receive its
state via `IInitialState::provideInitialState()` / `OCP.InitialState.loadState()` (never DOM
data attributes), use `role="status"`, NC CSS variables only, and keyboard-operable controls. It
MUST show the previewed set's name, a statement that only the current user sees it, a
**Publish** control, and a **Discard** control. Banner assets MUST NOT be loaded for any request
without an active preview.

#### Scenario: Banner appears on all themed pages for the previewer
@e2e exclude the banner is one script that every themed page loads, so a jsdom page proves it; which pages receive the script is the injection layer's part; vitest tests/vitest/previewBanner.spec.js::shows the preview by name as a status, with a Publish link to the theming settings (the link and the Discard button are native, so the keyboard reaches both)

- GIVEN an admin with an active preview of "Gemeente Amsterdam"
- WHEN they load Files, Dashboard, or the settings area
- THEN a banner MUST be visible reading "Preview: Gemeente Amsterdam" plus an
  only-visible-to-you notice (localized, English source keys)
- AND the banner MUST expose Publish and Discard controls operable by keyboard

#### Scenario: Discard from the banner
@e2e exclude the banner script runs in a jsdom page with fetch and reload replaced; vitest tests/vitest/previewBanner.spec.js::discards the preview with a DELETE and reloads the page

- GIVEN the banner is shown
- WHEN the admin activates Discard
- THEN the client MUST call `DELETE /settings/preview` and reload
- AND after the reload the active instance-wide set MUST render with no banner

#### Scenario: No banner payload without a preview

- GIVEN a request by any user without an active preview
- WHEN the page renders
- THEN neither `preview-banner.js`, `preview-banner.css`, nor the preview initial-state payload
  MUST be included in the response

@e2e exclude the banner's payload and assets are chosen in PHP and its controls are a vanilla script, both proven below the browser; covered by tests/Unit/Service/ThemePreviewBannerServiceTest.php::testActivePreviewEmitsAssetsAndState (banner assets and the preview state for the previewer), tests/Unit/Service/ThemePreviewBannerServiceTest.php::testInactivePreviewEmitsNothing (no payload without a preview), tests/vitest/previewBanner.spec.js::shows the preview by name, as a status, with a Publish link to the theming settings (the banner text, role and Publish) and tests/vitest/previewBanner.spec.js::discards the preview with a DELETE and reloads the page (Discard) (PHPUnit and vitest).

### Requirement: Preview Lifecycle Endpoints

The app MUST expose three admin-only endpoints, each annotated
`#[AuthorizedAdminSetting(OCA\Thematiq\Settings\Admin::class)]`: `POST /settings/preview`
(start, body `tokenSet`), `DELETE /settings/preview` (discard), and
`POST /settings/preview/publish` (publish). The acting uid MUST be resolved from `IUserSession`,
never from request input. Publish MUST promote the caller's previewed id to the instance-wide
`token_set` app value and clear the caller's preview user values; publish with no active
(non-expired) preview MUST return HTTP 400 and change nothing.

#### Scenario: Endpoints are admin-only
@e2e exclude covered in part by tests/Unit/Controller/PreviewControllerTest.php::testAllMethodsAreAdminAnnotated (phpunit): every preview endpoint carries the admin-setting check. Not asserted: a non-admin request rejected at runtime

- GIVEN an unauthenticated caller or an authenticated non-admin user
- WHEN any `/settings/preview*` endpoint is called
- THEN the request MUST be rejected by the `AuthorizedAdminSetting` check and no configuration
  MUST change

#### Scenario: Publish promotes preview to instance-wide active
@e2e exclude covered in part by tests/Unit/Service/ThemePreviewServiceTest.php::testPublishPreviewSetsAppValueAndClearsUserValues and tests/Unit/Controller/PreviewControllerTest.php::testPublishReturnsOkWithPublishedTokenSet (phpunit): the app value becomes the previewed set and the preview user values are deleted. Not asserted: other users' later page loads

- GIVEN admin `admin` has an active preview of `amsterdam` and the active set is
  `rijkshuisstijl`
- WHEN `POST /settings/preview/publish` is called by `admin`
- THEN the app value `token_set` MUST become `amsterdam`
- AND both preview user values for `admin` MUST be deleted
- AND every user's subsequent page loads MUST render `amsterdam`

#### Scenario: Publish without an active preview
@e2e exclude covered by tests/Unit/Service/ThemePreviewServiceTest.php::testPublishPreviewThrowsWhenNoActivePreview and tests/Unit/Controller/PreviewControllerTest.php::testPublishReturns400WhenNoActivePreview (phpunit)

- GIVEN the caller has no preview user values (or only expired ones)
- WHEN `POST /settings/preview/publish` is called
- THEN the response MUST be HTTP 400 and the app value `token_set` MUST be unchanged

@e2e exclude the endpoints answer admins only and publish writes app config, which a browser cannot read; covered by tests/Unit/Controller/PreviewControllerTest.php::testAllMethodsAreAdminAnnotated (admin-only), tests/Unit/Service/ThemePreviewServiceTest.php::testPublishPreviewSetsAppValueAndClearsUserValues (token_set promoted and both preview values deleted), tests/Unit/Controller/PreviewControllerTest.php::testPublishReturns400WhenNoActivePreview and tests/Unit/Service/ThemePreviewServiceTest.php::testPublishPreviewThrowsWhenNoActivePreview (publish without a preview) (PHPUnit).

### Requirement: Publish Runs The Existing Instance-Wide Dialogs
Publishing a preview from the UI MUST run the same guarded flow as a direct instance-wide token set
change; only confirmation MUST call `POST /settings/preview/publish`. The settings page's Publish
control MUST work for a preview started on that page without a reload, so it MUST be bound whenever
the control exists and read the current preview at click time, not at page load.

#### Scenario: Publish flows through apply and theming-sync dialogs
@e2e exclude covered by tests/vitest/previewBanner.spec.js::shows the preview by name as a status, with a Publish link to the theming settings and tests/vitest/admin-apply-dialog-writes.spec.js::in publish mode promotes the preview instead of setting the set, and ends the preview on the page (vitest: the banner link, the apply dialog for the previewed set, and the publish endpoint called only after confirmation; the theming sync is a section of the apply dialog in the code, not a second dialog)
- GIVEN an active preview of a set with theming metadata
- WHEN the admin activates Publish on the banner
- THEN the browser MUST navigate to the nldesign settings panel with the preview detected
- AND the apply dialog MUST open for the previewed set, followed by the theming-sync dialog on
  confirm
- AND only after confirmation MUST the publish endpoint be called

#### Scenario: Publish from a preview started on the settings page
@e2e exclude covered by tests/vitest/admin-apply-dialog-writes.spec.js::publishes a preview started on the page without a reload: the apply dialog for the previewed set, then the preview ends and the page carries the set (vitest)
- GIVEN the admin started a preview on the settings page and did not reload
- WHEN they activate the page's Publish control
- THEN the apply dialog MUST open for the previewed set, exactly as after a navigation
- AND on confirm the page MUST end its preview state (panel hidden, `activePreview` cleared) and
  carry the published set

#### Scenario: Cancelling the publish dialogs keeps the preview
@e2e exclude covered by tests/vitest/admin-apply-dialog-writes.spec.js::cancelling the apply dialog of a publish calls nothing and keeps the preview (vitest)
- GIVEN the apply dialog is open from a banner-initiated publish
- WHEN the admin cancels
- THEN no endpoint MUST be called, the preview user values MUST remain, and the banner MUST
  still show on subsequent pages

### Requirement: The Instrument Describes The Previewed Set
When a session preview is active, the component playground MUST describe the previewed set:
the token values it exports and the values its specimens are drawn with MUST be the
previewed set's, not the instance-wide one.

#### Scenario: The instrument follows the preview
@e2e exclude covered by tests/Unit/Settings/AdminInitialStateTest.php::testThePlaygroundDescribesThePreviewedSet and tests/Unit/Service/PlaygroundStateServiceTest.php::testItPublishesTheSetItWasAskedFor, ::testTheExportBaseIsWhatTheSetDeclares (phpunit: the specimens and the export are built for the previewed set)
- GIVEN an active session preview of a set other than the instance-wide one
- WHEN the admin opens the theming panel
- THEN the specimens MUST be drawn with the previewed set's values
- AND an export MUST serialise the previewed set

#### Scenario: A preview does not leak to other sessions
@e2e exclude covered by tests/Unit/Service/ThemePreviewServiceTest.php::testAnAdminsPreviewDoesNotReachAnotherUser (phpunit)
- GIVEN an admin previewing a set
- WHEN another user loads any page
- THEN that user MUST see the instance-wide set, exactly as before this change

### Requirement: Start And Discard Apply On The Settings Page
On the settings page, starting a preview MUST apply the previewed set's stylesheets to the page and show the preview panel; discarding MUST apply the instance-wide set's stylesheets and hide the panel. Neither MUST reload, except when the set that comes onto the page changes the top bar's scripts; then the page MUST reload as `token-set-apply-dialog` "The Page Reloads When The New Set Changes The Top Bar" describes, with "Previewing in your session only." or "Preview discarded." as the result. Other pages keep the server-rendered banner, which reads the session state on their next load.

#### Scenario: Start
@e2e exclude covered by tests/vitest/admin-apply-dialog-writes.spec.js::starts in place: the previewed run is read, the panel names the set, the active set is left alone (vitest) and tests/Unit/Service/ThemePreviewServiceTest.php::testStartPreviewWritesBothUserValuesWithExpiry (phpunit)
- GIVEN `zwolle` is selected and `rijkshuisstijl` is active, and both have the same top bar scripts
- WHEN the admin clicks "Preview in my session" and `POST /settings/preview` answers `ok`
- THEN the page MUST swap to `zwolle`'s stylesheet run
- AND the preview panel MUST become visible, naming `zwolle`
- AND `token_set` MUST still be `rijkshuisstijl`

#### Scenario: Start with another top bar
@e2e exclude covered by tests/vitest/admin-apply-top-bar-reload.spec.js::reloads when the previewed set has another top bar (vitest)
- GIVEN the page has the workplace top bar and `nextcloud` is selected
- WHEN the admin clicks "Preview in my session" and `POST /settings/preview` answers `ok`
- THEN the page MUST reload
- AND after the reload the page MUST show "Previewing in your session only. The page reloaded to show the new top bar."

#### Scenario: Start with unsaved work and another top bar
@e2e exclude covered by tests/vitest/admin-apply-top-bar-reload.spec.js::with unsaved work, asks before starting the preview; Cancel starts nothing (vitest)
- GIVEN the page has the workplace top bar, `nextcloud` is selected and the Layout panel holds choices waiting for Save
- WHEN the admin clicks "Preview in my session"
- THEN the panel MUST ask "Reload the page?" before `POST /settings/preview`
- AND Cancel MUST start no preview, and give focus back to the Preview button

#### Scenario: Discard
@e2e exclude covered by tests/vitest/admin-apply-dialog-writes.spec.js::discards in place: back to the active set, panel hidden, dropdown on the active set (vitest) and tests/Unit/Service/ThemePreviewServiceTest.php::testClearPreviewDeletesBothValues (phpunit)
- GIVEN a preview is active on the page, and the instance-wide set has the same top bar scripts
- WHEN the admin clicks Discard and `DELETE /settings/preview` returns
- THEN the page MUST swap back to the instance-wide set's run
- AND the panel MUST hide and the dropdown MUST show the instance-wide set

#### Scenario: Discard with another top bar
@e2e exclude covered by tests/vitest/admin-apply-top-bar-reload.spec.js::reloads when discarding brings back another top bar (vitest)
- GIVEN the previewed set has the workplace top bar and the instance-wide set does not
- WHEN the admin clicks Discard and `DELETE /settings/preview` returns
- THEN the page MUST reload
- AND after the reload the page MUST show "Preview discarded. The page reloaded to show the new top bar."

#### Scenario: Discard with unsaved work and another top bar
@e2e exclude covered by tests/vitest/admin-apply-top-bar-reload.spec.js::with unsaved work, asks before discarding; Cancel keeps the preview (vitest)
- GIVEN the previewed set has the workplace top bar, the instance-wide set does not, and the Layout panel holds choices waiting for Save
- WHEN the admin clicks Discard
- THEN the panel MUST ask "Reload the page?" before `DELETE /settings/preview`
- AND Cancel MUST keep the preview

#### Scenario: Module absent
@e2e exclude covered by tests/vitest/admin-apply-dialog-writes.spec.js::without layerSwap.js, starting and discarding a preview reload the page (vitest)
- GIVEN `js/lib/layerSwap.js` did not load
- WHEN a preview is started or discarded
- THEN the page MUST fall back to reloading, as before
