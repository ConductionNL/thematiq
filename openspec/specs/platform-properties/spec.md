# platform-properties Specification

## Purpose
What Nextcloud server provides around thematiq, and how thematiq composes with it: the core image slots, the domain, the legal links, the product name, the personal theme choice, admin delegation and the app store. Covers rows ast-upload-logo, ast-upload-background, ast-favicon, sur-custom-domain, sur-footer-links, sur-web-app-name, sco-user-choice, gov-delegated-role and gov-app-store-install.

## Requirements

### Requirement: An uploaded core logo wins over the set's logo (REQ-TPLAT-001)

Nextcloud core's Theming page SHALL remain the place where an administrator uploads a logo. thematiq SHALL NOT offer its own logo upload for the workspace header. When core holds an uploaded logo (`theming.logoMime` or `theming.logoheaderMime` is set), thematiq SHALL show that logo as it is and SHALL NOT replace it with the active token set's logo.

#### Scenario: An administrator uploaded a logo in core
@e2e exclude covered by tests/Unit/Service/LogoLayerServiceTest.php::testAnUploadedCoreLogoWinsOverTheSetsOwnLogo (phpunit)
- GIVEN an administrator uploaded a logo on core's Theming page
- AND the active token set ships a logo of its own
- WHEN a user opens any page
- THEN the header shows the uploaded logo

#### Scenario: No logo was uploaded
@e2e exclude covered by tests/Unit/Service/LogoLayerServiceTest.php::testAnUploadedCoreLogoWinsOverTheSetsOwnLogo (its no-upload case) and ::testASetsOwnLogoWithItsWatermarkAndEmblem (phpunit)
- GIVEN core holds no uploaded logo
- WHEN a user opens any page with a token set that ships a logo
- THEN the header shows the token set's logo

### Requirement: The login background is a core image slot (REQ-TPLAT-002)

Nextcloud core SHALL own the background image slot and its upload. thematiq SHALL write a background into that slot only through core's image manager, and only when an administrator applies a set through the theming sync. A reset to stock Nextcloud SHALL undo the background through core's own undo.

#### Scenario: A set with a background is synced
@e2e exclude covered by tests/Unit/Service/ThemingServiceTest.php::testABackgroundImageWritesItsOwnMimeAfterTheColourLeftItAlone (phpunit)
- GIVEN the active token set ships a background image
- WHEN the administrator confirms the theming sync
- THEN core's background slot holds that image and core's Theming page shows it

#### Scenario: An administrator resets to stock Nextcloud
@e2e exclude covered by tests/Unit/Service/ThemingServiceTest.php::testResetToDefaultsUndoesEverySyncedSetting (phpunit; background is undone)
- GIVEN thematiq wrote a background into core
- WHEN the administrator resets to stock Nextcloud
- THEN core's background returns to its default

### Requirement: The favicon is a core image slot the theming sync may fill (REQ-TPLAT-003)

Nextcloud core SHALL own the favicon slot, its upload and the icons it serves from it. thematiq SHALL write a favicon into that slot only through core's image manager, during a theming sync the administrator confirms in the dialog drawn by TqUpdateTheming. thematiq SHALL NOT serve a favicon file of its own and SHALL NOT replace a favicon uploaded in core.

When the active token set declares an SVG favicon under `img/logos/`, thematiq SHALL add a `<link rel="icon" type="image/svg+xml">` to that file on every page, so the set's emblem (for example zuiddrecht's) shows in the browser tab. A favicon uploaded in core is the one shown whenever the active set declares no usable SVG favicon: none, a raster file, or a path outside `img/logos/` adds no link.

#### Scenario: The sync dialog names the favicon
@e2e exclude covered by tests/vitest/themingPlan.spec.js::offers every image slot the set fills and core does not already hold (vitest)
- GIVEN the active token set ships a favicon
- WHEN the administrator opens the theming sync dialog
- THEN the favicon is listed among the images handed to core

#### Scenario: The active set's SVG favicon is linked on every page
@e2e exclude the link is a head tag proven at unit level; tests/Unit/Service/WorkspaceIconServiceTest.php::testTheListenerLinksTheSetFavicon
- GIVEN the active token set declares an SVG favicon under `img/logos/`
- WHEN a user opens any page, the login page included
- THEN the page head carries a `<link rel="icon" type="image/svg+xml">` to that file

#### Scenario: A favicon uploaded in core stays
@e2e exclude the listener adds no link here, so core's favicon is untouched; tests/Unit/Service/WorkspaceIconServiceTest.php::testTheListenerSkipsAnUnusableSetFavicon, and a sync that gives another slot back never touches it: tests/Unit/Service/ScheduledCoreThemingSyncTest.php::testAFaviconUploadedInCoreStaysWhileAnotherSlotIsGivenBack
- GIVEN an administrator uploaded a favicon in core
- AND the active token set declares no usable SVG favicon
- AND no theming sync runs
- WHEN a user opens any page
- THEN thematiq adds no icon link, so the browser tab shows the uploaded favicon

#### Scenario: A set without a favicon gives the previous set's back
@e2e exclude two syncs in a row on core theming; proven by tests/Unit/Service/ScheduledCoreThemingSyncTest.php (testASlotTheNewSetDoesNotFillIsGivenBack)
- GIVEN the theming sync filled the favicon slot from the previous set
- WHEN a set without a favicon is synced
- THEN the favicon slot MUST go back to Nextcloud's own and no longer be marked as synced
- AND a favicon an administrator uploaded in core, never synced by thematiq, MUST stay

#### Scenario: A favicon core cannot take is left out
@e2e exclude depends on the instance's Imagick build; proven by tests/Unit/Service/ThemingServiceTest.php (testApplyImagesLeavesOutAnImageCoreRefuses)
- GIVEN the active token set ships an SVG favicon and core's image manager refuses SVG favicons (no Imagick with SVG support)
- WHEN the theming sync runs
- THEN the favicon slot keeps what it has and is not listed as updated
- AND the other images, the colours and the change of set still apply

#### Scenario: An SVG favicon reaches core as a PNG
@e2e exclude core serves the favicon slot from a sync on core theming; proven by tests/Unit/Service/FaviconRasteriserTest.php and tests/Unit/Service/ThemingServiceTest.php (testTheFaviconReachesCoreAsTheRasterisedFile)
- GIVEN the active token set ships an SVG favicon and Imagick can read SVG
- WHEN the theming sync runs
- THEN core's favicon slot MUST receive a square 512 px PNG rendered from it, not the SVG
- AND `/apps/theming/icon/<app>`, which the web app manifest declares as a 512 px PNG, serves an image the browser accepts
- AND when the SVG cannot be rendered the slot is left to core, as for a favicon core cannot take

### Requirement: The workspace domain is server configuration (REQ-TPLAT-004)

The domain the workspace answers on SHALL be set in Nextcloud's `config.php` (`trusted_domains`, `overwrite.cli.url`) and in hosting, not in thematiq. Every URL thematiq writes into a page, a stylesheet or an email SHALL be built through Nextcloud's `IURLGenerator`, so it carries the configured domain.

#### Scenario: The workspace moves to the organisation's domain
@e2e tests/e2e/spec-coverage/platform-properties.spec.ts
- GIVEN an administrator serves the workspace on `werkplek.example.nl`
- WHEN a user opens a page with a token set that has a logo
- THEN every URL thematiq emitted on that page points at `werkplek.example.nl`

### Requirement: Legal links are core Theming fields (REQ-TPLAT-005)

The imprint and privacy statement links in the footer and on the login page SHALL be core Theming fields. thematiq SHALL NOT hide or restyle them out of view. The email footer links thematiq adds (privacy and accessibility statement) SHALL be thematiq settings and SHALL NOT change core's fields.

#### Scenario: A privacy link is set in core
@e2e tests/e2e/spec-coverage/platform-properties.spec.ts
- GIVEN an administrator set a privacy statement URL on core's Theming page
- WHEN a visitor opens the login page with any thematiq token set active
- THEN the privacy statement link is visible

### Requirement: Name, slogan and web address are core Theming fields (REQ-TPLAT-006)

The product name, slogan and web address SHALL be set on core's Theming page. thematiq SHALL NOT change their values. thematiq's own slogan setting SHALL only hide the slogan on the login page and SHALL leave core's stored slogan unchanged.

#### Scenario: The slogan is hidden
@e2e exclude covered in part by tests/Unit/Service/CssInjectionServiceTest.php::testConditionalStylesheetsLoadedWhenEnabled (phpunit: the hide-slogan sheet is loaded when the setting is on) and tests/Unit/HideSloganSheetTest.php::testOnlyTheLoginFooterIsHidden (phpunit: the sheet hides only the login page's guest footer, so no administration page loses its slogan); not asserted: the rendered login page, and that core still stores the slogan
- GIVEN core holds the slogan "Samen werken"
- WHEN the administrator turns on hiding the slogan in thematiq
- THEN the login page shows no slogan
- AND core's Theming page still shows "Samen werken"

#### Scenario: Applying a set leaves the name and web address alone
@e2e exclude covered by tests/Unit/Service/ThemingServiceTest.php::testApplyingASetAndResettingLeaveNameAndWebAddressAlone (phpunit; no write or undo reaches name, url, slogan or the legal links) and tests/Unit/Service/ScheduledCoreThemingSyncTest.php::testANameThematiqNeverWroteStays (an administrator's own name stays)
- GIVEN core holds the name "Werkplek Voorbeeld" and the web address `https://werkplek.example.nl`
- WHEN the administrator applies another token set and confirms the theming sync
- THEN every page title still shows "Werkplek Voorbeeld"
- AND core's Theming page still shows that name and that web address

### Requirement: Each user's theme choice comes from core (REQ-TPLAT-007)

Each user SHALL choose light, dark or high contrast in core's personal Appearance settings. thematiq SHALL follow that choice: its dark values SHALL apply when the user chose a dark theme, or chose none and the operating system asks for dark. thematiq SHALL NOT add a personal theme picker of its own.

#### Scenario: A user picks dark
@e2e exclude covered by tests/vitest/darkFilesFollowTheUsersChoice.spec.js::%s applies only for a user who chose dark, or chose nothing on a dark system (vitest) and tests/Unit/Service/CustomOverridesServiceDarkScopesTest.php::testDarkScopesWritten (phpunit)
- GIVEN the active token set has dark values
- WHEN a user chooses the dark theme in core's Appearance settings
- THEN that user's pages use the set's dark values
- AND other users keep their own choice

### Requirement: Theming can be delegated through core's admin delegation (REQ-TPLAT-008)

thematiq's administration section SHALL implement Nextcloud's `IDelegatedSettings`, so an administrator can grant a group access to it through core's "Administration privileges". The delegated section SHALL write only the app config keys `Admin::getAuthorizedAppConfig()` lists, and SHALL NOT list keys that only background jobs write.

#### Scenario: A brand manager edits the theme
@e2e exclude covered by tests/Unit/Settings/AdminDelegationTest.php::testThePanelIsADelegatedSetting and ::testEveryKeyThePanelWritesIsAuthorized (token_set) (phpunit)
- GIVEN an administrator delegated thematiq's section to the group "Communicatie"
- WHEN a member of "Communicatie" who is not an administrator picks another token set
- THEN the choice is saved and applies to every user

#### Scenario: A delegated user cannot write a job-internal key
@e2e exclude covered by tests/Unit/Settings/AdminDelegationTest.php::testJobOwnedKeysAreNotDelegable (phpunit)
- GIVEN a delegated user
- WHEN that user posts a value for an upstream freshness ETag key
- THEN Nextcloud refuses the write

### Requirement: thematiq installs and updates from the Nextcloud app store (REQ-TPLAT-009)

thematiq SHALL be published in the Nextcloud app store under the id `thematiq`, in the category `customization`, under the EUPL-1.2 licence, with the Nextcloud versions it supports declared in `appinfo/info.xml`. An administrator SHALL be able to install and update it from the Apps page without a shell.

#### Scenario: An administrator installs thematiq
@e2e exclude a store install needs the app store and a server with no stable page to drive; asserted by phpunit:OCA\Thematiq\Tests\Unit\AppInfo\InstallDeclarationsResolveTest::testEveryClassTheInstallDeclaresHasAFile and ::testEveryInstallStepAlsoRunsOnUpgrade (every install step, job, command and admin panel info.xml names has a file, and no install step is missing from post-migration), InfoXmlTest::testTheStoreFieldsAreDeclared (id, licence, category, version range); seen red with a step renamed and with a post-migration step removed)
- GIVEN a Nextcloud server within the declared version range with app store access
- WHEN an administrator clicks "Download and enable" for thematiq on the Apps page
- THEN thematiq is enabled and its section appears on the Theming administration page
