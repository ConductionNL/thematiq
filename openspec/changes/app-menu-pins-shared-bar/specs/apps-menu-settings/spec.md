## MODIFIED Requirements

### Requirement: Menu settings are checked before they are stored
`POST /apps/thematiq/app-menu/settings` with `{settings}` MUST store only the signed-in person's personal
keys and take no user id; a theming or configuration key MUST be refused with 400 naming it.
`POST /apps/thematiq/app-menu/defaults` MUST be for administrators only. Before anything is stored, every
value MUST be checked: `style` workplace or classic, `shape` round or square, `iconSize` small or large,
`iconColour` brand or neutral, `columns` 2 to 5, `rows` and `rowsAboveFold` 1 to 12, the switches true
or false, `order`, `pinned` and `hidden` lists of keys of entries the person can see, at most 6 pinned.
An unknown key or a value outside its rule MUST refuse the whole save with 400 naming the setting, and
nothing MUST be stored. A key sent as null MUST follow the default again.

#### Scenario: A person may not change the theming
@e2e exclude a request the page never sends: the settings form offers no such value, so only a hand-made request reaches this refusal; proven by PHPUnit tests/Unit/Controller/AppMenuSettingsControllerTest.php (testAPersonSavesOnlyTheirOwnKeys)
- GIVEN a person who is not an administrator
- WHEN they send `{columns: 3}`
- THEN the answer MUST be 400 naming `columns` and nothing MUST change

### Requirement: An additive list keeps the administrator's entries (REQ-TQPP-003)
With `pinned` additive, a person's pins MUST be the administrator's pins in their order, then the person's own that
the administrator did not pin, at most 6 in total. With `hidden` additive, the hidden apps MUST be the administrator's
and the person's together; a person MUST NOT be able to show an app the administrator hid. With `externalApps`
additive (and free, as before), the administrator's apps MUST come first, then the person's own. A save of an additive
list MUST store only the person's own entries: the administrator's entries in it MUST be dropped, not refused, and
for `pinned` the person's own MUST be cut so the total stays at most 6. The pins endpoint MUST follow the same rule
and answer with the effective pins.

#### Scenario: The administrator's pins stay
@e2e exclude covered by tests/Unit/Service/AppMenuPolicyTest.php::testTheAdministratorsPinsStay (phpunit: with Intranet, Mail and Calendar pinned and additive, Anna sending Deck and Mail stores only Deck, her menu pins Intranet, Mail, Calendar, Deck and Bob's keeps the administrator's three)
- GIVEN an administrator pinned Intranet, Mail and Calendar and made `pinned` additive
- AND Anna sends the pins Deck, Mail
- THEN Anna's stored pins MUST be Deck
- AND her menu MUST pin Intranet, Mail, Calendar, Deck

#### Scenario: Five pins in total
@e2e exclude covered by tests/Unit/Service/AppMenuPolicyTest.php::testFivePinsInTotal (phpunit)
- GIVEN an administrator pinned four apps and made `pinned` additive
- WHEN Anna pins Deck
- THEN her menu MUST pin the four and Deck

#### Scenario: Six pins in total
@e2e exclude covered by tests/Unit/Service/AppMenuPolicyTest.php::testSixPinsInTotal (phpunit)
- GIVEN an administrator pinned four apps and made `pinned` additive
- WHEN Anna pins Deck, Talk and Photos
- THEN her menu MUST pin the four, Deck and Talk only

#### Scenario: An app the administrator hid stays hidden
@e2e exclude covered by tests/Unit/Service/AppMenuPolicyTest.php::testAnAppTheAdministratorHidStaysHidden (phpunit)
- GIVEN an administrator hid Photos and made `hidden` additive
- WHEN Anna sends hidden apps Activity only
- THEN her menu MUST hide Photos and Activity
