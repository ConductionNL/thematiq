## ADDED Requirements

### Requirement: The administrator sets a personal policy per personal key (REQ-TQPP-001)
An administrator MUST be able to set, per personal key (`order`, `pinned`, `hidden`, `externalApps`,
`showCreateButton`, `showCreateRow`, `showContactsMenu`), one policy: `free` (a person may change it), `fixed` (the
administrator's value applies to everyone) or, for `pinned`, `hidden` and `externalApps` only, `additive` (a person
adds their own entries but cannot remove or reorder the administrator's). A key without a policy MUST be `free`, so an
install that never set one behaves as before. The policy MUST be stored as app value `thematiq` /
`menu.personalPolicy`, a JSON object of the keys that are not `free`. `POST /apps/thematiq/app-menu/defaults` MUST
accept it as `personalPolicy`; an unknown key, a policy that is not one of the three, or `additive` on any other key
MUST refuse the whole save with 400 naming `personalPolicy`, and nothing MUST be stored. `null` MUST make every key
`free` again. `DELETE /apps/thematiq/app-menu/defaults` MUST remove it too. A stored value that does not pass MUST be
read as `free` for the key it names.

#### Scenario: No policy leaves everything free
@e2e exclude Pure service logic: PHPUnit tests/Unit/Service/AppMenuPolicyTest.php
- GIVEN an install where nobody set a personal policy
- THEN every personal key MUST read as `free`
- AND a person's pins MUST still win over the administrator's

#### Scenario: Additive on a switch is refused
@e2e exclude Pure controller logic: PHPUnit tests/Unit/Controller/AppMenuSettingsControllerTest.php
- GIVEN an administrator
- WHEN they send `{personalPolicy: {showCreateRow: "additive"}}`
- THEN the answer MUST be 400 naming `personalPolicy` and nothing MUST change

#### Scenario: An unknown key is refused
@e2e exclude Pure service logic: PHPUnit tests/Unit/Service/AppMenuPolicyTest.php
- WHEN an administrator sends `{personalPolicy: {columns: "fixed"}}`
- THEN the save MUST be refused naming `personalPolicy`

### Requirement: A fixed key applies the administrator's value to everyone (REQ-TQPP-002)
With a key `fixed`, the effective settings of every person MUST carry the administrator's value (or the shipped one)
and ignore the person's stored value; for `externalApps` only the administrator's apps MUST be listed. The person's
stored value MUST NOT be deleted, so switching the key back to `free` restores it. `POST /apps/thematiq/app-menu/settings`
naming a fixed key, with a value or with null, MUST refuse the whole save with 400 naming the key.
`POST /apps/thematiq/app-menu/pins` MUST answer 403 when `pinned` is fixed and `POST /apps/thematiq/app-menu/order`
MUST answer 403 when `order` is fixed; nothing MUST be stored.

#### Scenario: A fixed order wins over the person's
@e2e exclude Pure service logic: PHPUnit tests/Unit/Service/AppMenuSettingsTest.php
- GIVEN an administrator set the order Files, Mail and made `order` fixed
- AND Anna had saved the order Mail, Files
- THEN Anna's menu MUST have the order Files, Mail
- WHEN the administrator makes `order` free again
- THEN Anna's menu MUST have the order Mail, Files

#### Scenario: A person cannot change a fixed switch
@e2e exclude Pure controller logic: PHPUnit tests/Unit/Controller/AppMenuSettingsControllerTest.php
- GIVEN `showCreateRow` is fixed
- WHEN Anna sends `{showCreateRow: false}`
- THEN the answer MUST be 400 naming `showCreateRow` and nothing MUST change

#### Scenario: Drag to pin is refused when pins are fixed
@e2e exclude Pure controller logic: PHPUnit tests/Unit/Controller/AppMenuPinsControllerTest.php
- GIVEN `pinned` is fixed
- WHEN Anna drags Deck to the pins
- THEN the answer MUST be 403 and her stored pins MUST NOT change

### Requirement: An additive list keeps the administrator's entries (REQ-TQPP-003)
With `pinned` additive, a person's pins MUST be the administrator's pins in their order, then the person's own that
the administrator did not pin, at most 5 in total. With `hidden` additive, the hidden apps MUST be the administrator's
and the person's together; a person MUST NOT be able to show an app the administrator hid. With `externalApps`
additive (and free, as before), the administrator's apps MUST come first, then the person's own. A save of an additive
list MUST store only the person's own entries: the administrator's entries in it MUST be dropped, not refused, and
for `pinned` the person's own MUST be cut so the total stays at most 5. The pins endpoint MUST follow the same rule
and answer with the effective pins.

#### Scenario: The administrator's pins stay
@e2e exclude Pure service logic: PHPUnit tests/Unit/Service/AppMenuSettingsTest.php
- GIVEN an administrator pinned Intranet, Mail and Calendar and made `pinned` additive
- AND Anna sends the pins Deck, Mail
- THEN Anna's stored pins MUST be Deck
- AND her menu MUST pin Intranet, Mail, Calendar, Deck

#### Scenario: Five pins in total
@e2e exclude Pure service logic: PHPUnit tests/Unit/Service/AppMenuSettingsTest.php
- GIVEN an administrator pinned four apps and made `pinned` additive
- WHEN Anna pins Deck and Talk
- THEN her menu MUST pin the four and Deck only

#### Scenario: An app the administrator hid stays hidden
@e2e exclude Pure service logic: PHPUnit tests/Unit/Service/AppMenuSettingsTest.php
- GIVEN an administrator hid Photos and made `hidden` additive
- WHEN Anna sends hidden apps Activity only
- THEN her menu MUST hide Photos and Activity

### Requirement: Menu settings show what a person may not change (REQ-TQPP-004)
`GET /apps/thematiq/app-menu/settings` MUST return `policy` (every personal key with its policy) and `adminValues`
(the administrator's values of the personal keys) to every signed-in person. In the person's scope of the Menu
settings dialog a fixed key MUST be shown read-only with "Ingesteld door de beheerder"; an additive list MUST show the
administrator's entries first, locked, with the same note. In the administrator's menu settings every personal key
MUST offer "Gebruikers mogen dit aanpassen", "Alleen toevoegen" (only for the three lists) and "Vast". Strings MUST be
in Dutch and English, sentence case.

#### Scenario: A fixed switch is read-only
@e2e exclude Component logic: vitest tests/vitest/menuSettingsPolicy.spec.js
- GIVEN `showCreateRow` is fixed
- WHEN Anna opens Menu settings
- THEN the Create row switch MUST be disabled with "Ingesteld door de beheerder"

#### Scenario: The administrator's pins are locked
@e2e exclude Component logic: vitest tests/vitest/menuSettingsPolicy.spec.js
- GIVEN `pinned` is additive and the administrator pinned Mail
- WHEN Anna opens Menu settings
- THEN Mail MUST be listed first among the pins and MUST NOT offer unpin

### Requirement: The personal policy is audited and can be seeded (REQ-TQPP-005)
A change of `menu.personalPolicy` through the defaults endpoint MUST be logged in the theming audit trail as
`toggle_changed` with key `menu.personalPolicy` and the old and new JSON. The configuration bundle MUST export the
policy as `appMenu.personalPolicy` and import it with the same check (a value that does not pass is a bundle error and
nothing is imported). An install MAY seed it with `occ config:app:set thematiq menu.personalPolicy`.

#### Scenario: A changed policy is audited
@e2e exclude Pure controller logic: PHPUnit tests/Unit/Controller/AppMenuSettingsControllerTest.php
- GIVEN `pinned` is free
- WHEN an administrator makes it additive
- THEN the audit trail MUST hold `toggle_changed` for `menu.personalPolicy` with old `{}` and new `{"pinned":"additive"}`

#### Scenario: A bundle carries the policy
@e2e exclude Pure service logic: PHPUnit tests/Unit/Service/ConfigBundleServiceTest.php
- GIVEN a bundle with `appMenu.personalPolicy` `{"pinned":"additive","hidden":"additive"}`
- WHEN it is imported
- THEN `menu.personalPolicy` MUST hold that object
