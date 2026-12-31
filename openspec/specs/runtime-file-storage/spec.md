# runtime-file-storage Specification

## Purpose
Keep what thematiq writes at runtime out of its app directory, so Nextcloud's code integrity check passes and an app update loses nothing an admin made.

## Requirements

### Requirement: The app directory stays as shipped
thematiq MUST NOT create, change or delete any file inside its own app directory during install, upgrade, a web request or an `occ` command.

@e2e exclude Asserted by hashing the app directory before and after a full admin session in `tests/Unit/Service/RuntimeFile/RuntimeFileWiringTest.php` (`RuntimeFileWiringTest::testACustomHouseStyleLeavesTheAppDirectoryUnchanged`), and by `testNothingInLibWritesFilesOutsideTheKnownPlaces` in the same file; checked live on 8080 on 2026-10-02 (13,396 files, unchanged). A browser cannot observe file hashes.

#### Scenario: A custom house style leaves the directory unchanged

@e2e exclude covered by tests/Unit/Service/RuntimeFile/RuntimeFileWiringTest.php::testACustomHouseStyleLeavesTheAppDirectoryUnchanged (phpunit)

- GIVEN the hash of every file in the app directory is recorded
- WHEN an admin uploads a token set with a logo and a background, applies it, saves token overrides and saves custom CSS
- THEN the hash of every file in the app directory MUST be unchanged
- AND no file MUST have been added or removed

#### Scenario: Rendering a page writes nothing
@e2e exclude covered by tests/Unit/Service/RuntimeFile/RuntimeFileWiringTest.php::testNothingInLibWritesFilesOutsideTheKnownPlaces (phpunit): every file write in lib is on an allowlist, and none of its entries is on the render path (the locator's one write is a temporary copy from ITempManager, outside the app directory); a browser cannot observe the app directory
- GIVEN no overrides were ever saved
- WHEN a themed page is rendered
- THEN no file MUST be created in the app directory

#### Scenario: Install and upgrade write nothing
@e2e exclude covered in part by tests/Unit/Service/RuntimeFile/RuntimeFileWiringTest.php::testTheRepairStepMovesAnOlderInstallsFilesAndKeepsShippedOnes (phpunit: the only repair step that touches the app directory leaves every shipped file byte for byte) and ::testNothingInLibWritesFilesOutsideTheKnownPlaces; the comparison against appinfo/signature.json itself is not asserted, and a browser cannot observe it
- GIVEN a fresh copy of the release
- WHEN the app is enabled and every repair step runs
- THEN the app directory MUST match `appinfo/signature.json`

### Requirement: Runtime files live in app data
Every file thematiq writes at runtime MUST be stored in Nextcloud's app data for thematiq.

@e2e exclude Storage location is a server-side fact; the visible result is covered by "An uploaded logo is shown".

#### Scenario: An uploaded set is stored in app data
@e2e exclude covered by tests/Unit/Service/RuntimeFile/RuntimeFileWiringTest.php::testACustomHouseStyleLeavesTheAppDirectoryUnchanged (phpunit: an uploaded set is written to the store and the app directory is unchanged) and tests/Unit/Service/RuntimeFile/RuntimeFileStorageTest.php::testAnUploadedSetIsReadFromTheStoreAndServedByRoute (phpunit: css/tokens/gemeente-voorbeeld.css is read from the store and does not exist in the app directory)
- GIVEN an admin uploads token set `gemeente-voorbeeld`
- WHEN the upload succeeds
- THEN its stylesheet MUST be stored in thematiq's app data
- AND `css/tokens/gemeente-voorbeeld.css` MUST NOT exist in the app directory

#### Scenario: Overrides survive an app update
@e2e exclude covered in part by tests/Unit/Service/RuntimeFile/RuntimeFileWiringTest.php::testACustomHouseStyleLeavesTheAppDirectoryUnchanged (phpunit: saved overrides land in app data, not in the app directory a release replaces) and tests/Unit/Service/RuntimeFile/RuntimeFileStorageTest.php::testTheStoreWinsOverAStaleAppDirectoryCopyOfARuntimeFile (phpunit: the overrides are read from the store); replacing the app directory is not driven
- GIVEN an admin saved token overrides
- WHEN the app directory is replaced by a newer release
- THEN the overrides MUST still apply on the next page render

### Requirement: Runtime files are served by route
Stylesheets and images stored in app data MUST be served by public routes that carry a revision in the URL and a long-lived cache header.

#### Scenario: An uploaded logo is shown
@e2e exclude covered in part by tests/Unit/Service/RuntimeFile/RuntimeFileWiringTest.php::testTheRouteServesARuntimeFileWithAPolicyThatRunsNothing (phpunit: an uploaded logo is served by the runtime file route) and tests/Unit/Service/RuntimeFile/RuntimeFileStorageTest.php::testAnUploadedSetIsReadFromTheStoreAndServedByRoute (phpunit: a stored file's URL is the runtime route); that the Files header shows it is not asserted by a browser test yet
- GIVEN an admin applied a set with an uploaded logo
- WHEN any user opens the Files app
- THEN the header MUST show that logo
- AND the browser MUST have loaded it from thematiq's runtime file route

#### Scenario: A change gets a new URL
@e2e exclude covered by tests/Unit/Service/RuntimeFile/RuntimeFileStorageTest.php::testTheDirectoryStoreRoundTripsAndRevisesOnChange (phpunit) and tests/Unit/Service/RuntimeFile/AppDataRuntimeFileStoreTest.php::testTheRevisionFollowsTheEtagTimeAndSize (phpunit)
- GIVEN a page links the overrides stylesheet with revision 4
- WHEN the admin saves new overrides
- THEN the next page MUST link it with a different revision

#### Scenario: An unknown name is refused
@e2e exclude covered by tests/Unit/Service/RuntimeFile/RuntimeFileWiringTest.php::testTheRouteRefusesEverythingElse (phpunit: the route answers 404 for `css/tokens/../../config/config.php`, `/etc/passwd`, a name outside the set, an absent file and a shipped set) and tests/Unit/Service/RuntimeFile/RuntimeFileStorageTest.php::testTheStoreRefusesANameOutsideTheSet (phpunit: the store refuses to write a `../` name); path validation of a public route, no browser surface
- GIVEN a request for a runtime file whose name is not one thematiq writes, such as `../../config/config.php`
- WHEN the route handles it
- THEN it MUST return 404 without reading anything outside thematiq's app data

### Requirement: Existing runtime files are moved on upgrade
An upgrade MUST move every runtime file found in the app directory into app data and remove it from the app directory.

@e2e exclude Repair-step behaviour; asserted in PHPUnit and by the integrity scenario above.

#### Scenario: An install from before this change
@e2e exclude covered by tests/Unit/Service/RuntimeFile/RuntimeFileWiringTest.php::testTheRepairStepMovesAnOlderInstallsFilesAndKeepsShippedOnes (phpunit: custom-overrides.css, an uploaded set and an uploaded logo end up in the store and are gone from the app directory)
- GIVEN the app directory holds `css/custom-overrides.css` and `img/logos/gemeente-voorbeeld.png` from an older version
- WHEN the upgrade's repair steps run
- THEN both MUST be readable from app data
- AND neither MUST remain in the app directory

#### Scenario: A file that is already in app data is not overwritten
@e2e exclude covered by tests/Unit/Service/RuntimeFile/RuntimeFileWiringTest.php::testTheRepairStepKeepsANewerStoredCopy (phpunit)
- GIVEN app data already holds a newer `custom-overrides.css`
- WHEN the repair step finds an older copy in the app directory
- THEN the app data copy MUST be kept
- AND the app directory copy MUST be removed

### Requirement: Shipped dark variants are never regenerated at runtime
The dark variant of a shipped token set MUST come from the release, and a test MUST fail when a committed dark variant is stale for its source.

@e2e exclude Build-time freshness check.

#### Scenario: The generator changes
@e2e exclude covered by tests/Unit/Service/RuntimeFile/RuntimeFileWiringTest.php::testEveryShippedDarkVariantIsFreshForItsSource (phpunit: fails with the stale set ids when a committed dark file does not carry the current generator version and source hash) and tests/Unit/Service/DarkPaletteServiceTest.php::testAnArtefactFromAnOlderGeneratorIsNotFresh (phpunit)
- GIVEN the dark palette generator changes how it derives a colour
- WHEN the unit suite runs without regenerating the committed dark files
- THEN the freshness test MUST fail and name the stale sets

#### Scenario: Forcing regeneration touches only uploaded sets
@e2e exclude covered by tests/Unit/Service/RuntimeFile/RuntimeFileWiringTest.php::testAShippedDarkVariantIsNeverRewrittenAtRuntime (phpunit: a forced run on a shipped set writes nothing and leaves the app directory unchanged) and ::testAnUploadedSetGetsItsDarkVariantInTheStore (phpunit); the command passes its --force to that same generateAndWrite call (lib/Command/GenerateDarkVariants.php)
- GIVEN an admin forces dark-variant regeneration from the command line
- WHEN it finishes
- THEN only uploaded sets MUST have new dark variants, in app data
- AND no shipped dark file MUST have changed
