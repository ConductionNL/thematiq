## ADDED Requirements

### Requirement: A synced set gets the name it declares

While Nextcloud's theme follows the active set, the catch-up SHALL apply that set again when it declares a theming name that has not been written into Nextcloud, even when the set was recorded as synced. Once the name is written the catch-up SHALL leave the set alone.

#### Scenario: A set synced before names existed gets its name
- **GIVEN** the tenant follows the set `zuiddrecht`, which declares the name "Gemeente Zuiddrecht", and the set is recorded as synced but no name was written
- **WHEN** the catch-up runs
- **THEN** the set SHALL be applied and Nextcloud's name SHALL be "Gemeente Zuiddrecht"
- @e2e exclude {no screen: a timed job; asserted by CoreThemingCatchUpTest::testASyncedSetThatNeverGotItsNameIsAppliedAgain and ScheduledCoreThemingSyncTest::testASetIsBehindUntilItsNameWasWritten}

#### Scenario: A set whose name is written is left alone
- **GIVEN** the recorded synced name equals the set's name
- **WHEN** the catch-up runs
- **THEN** nothing SHALL be applied
- @e2e exclude {no screen: a timed job; asserted by CoreThemingCatchUpTest::testASyncedSetWhoseNameIsWrittenIsLeftAlone}
