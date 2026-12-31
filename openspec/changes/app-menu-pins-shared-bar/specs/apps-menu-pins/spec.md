## MODIFIED Requirements

### Requirement: A person pins apps to the top bar
In the workplace header, the person's pinned apps MUST show right after the grid button, in a
navigation landmark named "Pinned apps", as 40 px links with the app's icon and the app's name as
their accessible name. A pin of the page's own app MUST carry `aria-current="page"`. A pin whose app
the person cannot see MUST be left out. Dragging an entry of the open apps menu onto the top bar MUST
show a dashed drop slot after the pins with the hint "Drop to pin" (a status) and a chip with the
app under the pointer; releasing it there MUST pin the app at the end. With focus on an entry of the
menu, Alt+P MUST pin it, or unpin it when it is pinned. At most 6 apps MAY be pinned: a seventh MUST
NOT be added, the live region MUST say "You can pin up to 6 apps." ("Je kunt maximaal 6 apps vastzetten."),
and while an app is dragged over the full bar no drop slot MUST show and its chip MUST show the same text.
A pin or unpin MUST be said in a polite live region. The footer MUST read "Drag an app to reorder it or pin
it to the top bar." and "Alt with an arrow key moves, Alt+P pins or unpins."

An entry whose address holds no app id after `/apps/` (an app that links to another program, such as
`integration_openproject` linking to OpenProject) MUST be keyed by the id of the Nextcloud navigation entry
with that address, never by its place in the menu, so its pin and its place in the order survive a reload.

#### Scenario: Drag an app onto the top bar
@e2e exclude covered by tests/vitest/appMenuPins.spec.js::pins an app dragged onto the bar, with a drop slot and its hint (vitest)
- GIVEN the open apps menu and Files pinned
- WHEN Deck is dragged onto the top bar
- THEN a dashed slot with "Drop to pin" MUST show
- AND after release Deck MUST be pinned after Files

#### Scenario: Pin with the keyboard
@e2e exclude covered by tests/vitest/appMenuPins.spec.js::pins and unpins the focused app with Alt+P, says so and saves (vitest)
- GIVEN focus on Mail in the open apps menu
- WHEN Alt+P is pressed
- THEN Mail MUST be pinned and the live region MUST say "Mail pinned to the top bar."

#### Scenario: Pin an app that links to another program
@e2e exclude covered by tests/vitest/appMenuPins.spec.js::pins an app whose navigation entry links to another program, under the id the server knows (vitest)
- GIVEN the navigation entry `integration_openproject` links to `https://openproject.example.org`, an address without `/apps/`
- WHEN the person pins its tile and reloads the page
- THEN the pin MUST be stored as `integration_openproject` and still be in the bar, leading to that address

#### Scenario: The bar is full
@e2e exclude covered by tests/vitest/appMenuPins.spec.js::shows on the chip that the bar is full (vitest)
- GIVEN six apps pinned
- WHEN Deck is dragged from the open apps menu over the top bar
- THEN no drop slot MUST show and the chip under the pointer MUST say "You can pin up to 6 apps."
- AND releasing it MUST pin nothing

### Requirement: Pins are stored for the person on the server
The pins MUST be saved in the person's own user settings (user value `thematiq` / `menu.pinned`, the personal key of the menu settings)
through `POST /apps/thematiq/app-menu/pins` with `{pins: [keys]}`, and MUST be in the
`thematiq/app-menu` initial state as `pins`. The endpoint MUST take no user id and MUST refuse a request
without a session. Before storing, the server MUST keep only keys of entries the person can see: an
app in their Nextcloud navigation, by its id or the app id in its address, or an external app of the
menu. Malformed keys and duplicates MUST be dropped, at most 6 kept, and an empty list MUST remove the
value.

#### Scenario: What may not be pinned is dropped
@e2e exclude Pure service logic: PHPUnit tests/Unit/Service/AppMenuPinsTest.php
- GIVEN the pins `["files", "Files", "files", "admin_audit", "external-code", "deck", "mail", "talk", "notes", "calendar"]` and a person who cannot see `admin_audit`
- WHEN they are saved
- THEN `["files", "external-code", "deck", "mail", "talk", "notes"]` MUST be stored

#### Scenario: One person's pins are not another's
@e2e exclude covered by tests/Unit/Controller/AppMenuPinsControllerTest.php::testItWritesOnlyTheSignedInUsersKnownApps (phpunit)
- GIVEN a person saves pins
- THEN only that person's user value MUST change

## ADDED Requirements

### Requirement: A person puts the pins in order
A pin dragged along the top bar MUST take the place under the pointer while it is dragged (before the first other
drawn pin whose middle lies past the pointer), and MUST keep that place when it is released anywhere on the bar,
past the last pin too. The order MUST be saved, and the live region MUST say the pin's new place. A pin that is not
drawn (an app the person cannot see now) MUST keep its own place in the stored list. A cancelled drag MUST change
nothing. Releasing a pin off the bar MUST still unpin it.

#### Scenario: Drag a pin to another place
@e2e exclude covered by tests/vitest/appMenuPins.spec.js::moves a pin dragged along the bar, says so and saves the order (vitest)
- GIVEN Files, Deck and Mail pinned
- WHEN Files is dragged past Mail and released on the bar
- THEN the pins MUST be Deck, Mail and Files
- AND the live region MUST say Files moved to place 3 of 3

#### Scenario: Released beside the last pin
@e2e exclude covered by tests/vitest/appMenuPins.spec.js::keeps a pin released on the bar after the last one (vitest)
- GIVEN Files and Deck pinned
- WHEN Files is dragged to the empty part of the bar after Deck and released
- THEN the pins MUST be Deck and Files, and nothing MUST be unpinned

#### Scenario: A pin that is not drawn keeps its place
@e2e exclude covered by tests/vitest/appMenuPins.spec.js::keeps the place of a pin that is not drawn (vitest)
- GIVEN the stored pins Files, Photos, Deck and a person who cannot see Photos now
- WHEN Deck is dragged before Files
- THEN the stored pins MUST be Deck, Photos, Files

### Requirement: The pins and the bar in OpenProject are the same
For a person who connected their account in the OpenProject integration (`integration_openproject` enabled for them
and its user value `user_name` set), whose OpenProject answers `/api/v3/thematiq_bar`, and whose pins the administrator
leaves free, the pins and their bar in OpenProject MUST be kept the same. thematiq MUST call that endpoint only through
the integration's own service with that person's own token, and MUST read or write only that person's bar. A change here
MUST be sent when it is saved; a change there MUST show here on the next page, and when the person returns to an open
page (`visibilitychange` to visible, or `pageshow` from the back/forward cache), through
`POST /apps/thematiq/app-menu/pins/sync` (no user id, 401 without a session, answers `{pins}` or `{pins: null}`).
The `thematiq/app-menu` initial state MUST carry `pinsShared: true` for such a person. The first time, both lists MUST
be joined, the pins here first, at most 6. A pin that bar cannot hold (not in its `known`) MUST stay here, in its place.
A bar that came from OpenProject MUST NOT be sent back. When both changed, the pins here MUST win. When OpenProject
does not answer, the pins MUST stay as they are, page loads MUST leave it alone for 15 minutes, and a later change or
page MUST send what it missed. An answer MUST NOT replace pins the person changed after the call started. An OpenProject
that answers 404 MUST leave the pins local, as without the integration.

#### Scenario: The first time both lists are joined
@e2e exclude covered by tests/Unit/Service/AppMenuSharedPinsTest.php::testTheFirstTimeBothListsAreJoined (phpunit)
- GIVEN Files and Mail pinned here, and a bar in OpenProject with Mail and Talk
- WHEN the person opens a page
- THEN the pins MUST be Files, Mail and Talk
- AND Files, Mail and Talk MUST be sent to OpenProject

#### Scenario: A bar changed in OpenProject
@e2e exclude covered by tests/Unit/Service/AppMenuSharedPinsTest.php::testABarChangedInOpenProjectComesBackAndKeepsThePinsItCannotHold (phpunit)
- GIVEN Files and Dashboard pinned and shared, and a bar that cannot hold Dashboard
- WHEN the person makes the bar in OpenProject Mail and Files
- THEN the pins MUST be Mail, Dashboard and Files, and nothing MUST be sent back

#### Scenario: Both changed
@e2e exclude covered by tests/Unit/Service/AppMenuSharedPinsTest.php::testWhenBothChangedThePinsHereWin (phpunit)
- GIVEN shared pins Files and Mail
- WHEN the bar in OpenProject becomes Talk and the person here unpins Mail before the next sync
- THEN the pins MUST be Files, and Files MUST be sent to OpenProject

#### Scenario: OpenProject does not answer
@e2e exclude covered by tests/Unit/Service/AppMenuSharedPinsTest.php::testWithoutAnAnswerThePinsStayAndTheChangeIsSentLater (phpunit)
- GIVEN shared pins and an OpenProject that is down
- WHEN the person pins Mail
- THEN Mail MUST be pinned
- AND page loads in the next 15 minutes MUST NOT call OpenProject
- AND Mail MUST be sent once OpenProject answers again

#### Scenario: The administrator fixed the pins
@e2e exclude covered by tests/Unit/Service/AppMenuSharedPinsTest.php::testPinsUnderAPolicyAreNotShared (phpunit)
- GIVEN the administrator made `pinned` fixed
- WHEN a connected person opens a page
- THEN no pins MUST be read from or sent to OpenProject

#### Scenario: A person without the integration
@e2e exclude covered by tests/Unit/Service/AppMenuSharedPinsTest.php::testAPersonWhoDidNotConnectIsLeftAlone (phpunit)
- GIVEN a person who did not connect their OpenProject account
- WHEN they pin Mail
- THEN OpenProject MUST NOT be called and the initial state MUST NOT carry `pinsShared`

#### Scenario: An open page follows OpenProject
@e2e exclude covered by tests/vitest/appMenuPins.spec.js::takes over the pins from the sync when the page becomes visible, unless the person changed them meanwhile (vitest)
- GIVEN an open Nextcloud page with `pinsShared` and the pins Files
- WHEN the person changes the bar in OpenProject to Files and Mail and comes back to the Nextcloud tab
- THEN the bar MUST show Files and Mail without a reload

### Requirement: OpenProject's app menu shows the fleet apps offered here
For a person whose pins and bar are kept the same (the requirement above), thematiq MUST send OpenProject the
Conduction fleet apps this person can open here, with their names in the person's language and their paths, whenever
that list changes and OpenProject's answer carries `offered`. It MUST send no app the person cannot open, no full URL
and nothing to an OpenProject whose answer has no `offered` key. This MUST also run when the administrator fixed the pins.

#### Scenario: Pipelinq for a person who has it
- GIVEN Anna can open Pipelinq and Dossiq here, and her OpenProject answers with `offered` null
- WHEN her next page loads
- THEN thematiq MUST post `offered` with `pipelinq` and `dossiq`, in the order of her app menu, with their names here

#### Scenario: An app restricted to another group
- GIVEN Pipelinq is restricted to a group Bob is not in
- WHEN thematiq sends Bob's offered list
- THEN the list MUST NOT hold `pipelinq`

#### Scenario: Nothing changed
- GIVEN the offered list equals the one last sent
- WHEN a page loads
- THEN thematiq MUST NOT post `offered` again

### Requirement: The bar in OpenProject shows the person's name here
For a person who connected their account in the OpenProject integration, the trimmed Nextcloud display name (at most
255 characters) MUST be sent to `/api/v3/thematiq_bar` as `{name}` when the bar there shows another name, also when the
administrator fixed the pins. It MUST NOT be sent to an OpenProject whose answer has no `name` key, nor when the
display name is empty. The name goes one way: nothing MUST change in Nextcloud.

#### Scenario: The name of a person
@e2e exclude covered by tests/Unit/Service/AppMenuSharedPinsTest.php::testTheNameGoesAlongOnceAndOnlyToABarThatKnowsIt (phpunit)
- GIVEN Anna de Vries, whose bar in OpenProject has no name yet
- WHEN she opens a page, and then another
- THEN the name MUST be sent once

#### Scenario: An older OpenProject plugin
@e2e exclude covered by tests/Unit/Service/AppMenuSharedPinsTest.php::testTheNameGoesAlongOnceAndOnlyToABarThatKnowsIt (phpunit)
- GIVEN an OpenProject whose answer has no `name` key
- WHEN Anna opens a page
- THEN no name MUST be sent
