## ADDED Requirements

### Requirement: A token set may carry apps menu defaults (REQ-TQSM-001)
A token set's entry in `token-sets.json` MAY carry a `menu` block whose keys are apps menu settings. The menu MUST read the shipped values, then the active set's `menu` block, then the administrator's values, then a person's own keys as the personal policy allows. Each value of the block MUST pass the rule an administrator's value passes; a key that names no setting, or a value outside its rule, MUST be left out so the shipped value applies. The admin page MUST show the set's values as the base, and Reset to default MUST return to them.

#### Scenario: The set's pins apply where the administrator set none
@e2e exclude covered by tests/Unit/Service/AppMenuSetDefaultsTest.php::testTheSetsValuesApplyWhereTheAdministratorSetNone (phpunit)
- **GIVEN** the active set is `officeeu` and its `menu` block pins launchpad and files
- **AND** the administrator has not set `menu.pinned`
- **WHEN** the menu settings are read
- **THEN** the pinned apps are launchpad and files

#### Scenario: The administrator wins over the set
@e2e exclude covered by tests/Unit/Service/AppMenuSetDefaultsTest.php::testTheAdministratorsValueWinsOverTheSets (phpunit)
- **GIVEN** the active set pins launchpad and files
- **WHEN** the administrator pins deck
- **THEN** the pinned apps are deck

#### Scenario: A wrong entry falls back to the shipped value
@e2e exclude covered by tests/Unit/Service/AppMenuSetDefaultsTest.php::testAWrongEntryFallsBackToTheShippedValue (phpunit)
- **GIVEN** the active set's `menu` block sets `columns` to 99 and an unknown key
- **WHEN** the menu settings are read
- **THEN** `columns` has its shipped value and the unknown key is absent

#### Scenario: A set without a menu block changes nothing
@e2e exclude covered by tests/Unit/Service/AppMenuSetDefaultsTest.php::testASetWithoutAMenuBlockKeepsTheShippedValues (phpunit)
- **GIVEN** the active set has no `menu` block
- **WHEN** the menu settings are read
- **THEN** they equal the shipped values plus the administrator's
