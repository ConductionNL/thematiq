# Delta: theming-sync

## ADDED Requirements

### Requirement: A set may give Nextcloud its name

A token set's `theming` block MAY carry `name`: a non-empty string of at most 250 characters. Applying the set to Nextcloud's theme SHALL write it as core theming `name`, together with the colours and the images, and SHALL record that thematiq wrote it (`synced_name`). A longer name SHALL NOT be written. Applying a set without `name`, or Nextcloud's own set, SHALL give back to Nextcloud's default only a name thematiq recorded as written; a name an administrator set in Nextcloud's theming panel SHALL stay. Capturing Nextcloud's branding into a theme SHALL keep core theming's name when one is set.

#### Scenario: The municipality's set names the instance

- **GIVEN** Nextcloud's theme follows the set and core theming has no name
- **WHEN** the `zuiddrecht` set is applied to Nextcloud's theme
- **THEN** core theming `name` SHALL be `Gemeente Zuiddrecht` and `synced_name` SHALL record it
- @e2e exclude {the name reaches core theming through the background job or occ; asserted by ScheduledCoreThemingSyncTest::testTheSetsNameIsWrittenAndRecorded}

#### Scenario: The next set without a name gives the name back

- **GIVEN** thematiq wrote `Gemeente Zuiddrecht` as the name
- **WHEN** a set without `name` is applied, or Nextcloud's own set
- **THEN** core theming's name SHALL be undone and `synced_name` SHALL be gone
- @e2e exclude {core theming state; asserted by ScheduledCoreThemingSyncTest::testASetWithoutANameGivesBackTheNameThematiqWrote and testTheDefaultSetGivesBackTheSyncedName}

#### Scenario: An administrator's own name stays

- **GIVEN** an administrator typed a name in Nextcloud's theming panel and thematiq never wrote one
- **WHEN** a set without `name` is applied
- **THEN** the name SHALL stay
- @e2e exclude {core theming state; asserted by ScheduledCoreThemingSyncTest::testANameThematiqNeverWroteStays}
