# apps-menu-pins Specification

## Purpose
Apps a person pins to the top bar from the workplace apps menu, by dragging or with Alt+P, stored for that person on the server.

## Requirements

### Requirement: A person pins apps to the top bar
In the workplace header, the person's pinned apps MUST show right after the grid button, in a
navigation landmark named "Pinned apps", as 40 px links with the app's icon and the app's name as
their accessible name. A pin of the page's own app MUST carry `aria-current="page"`. A pin whose app
the person cannot see MUST be left out. Dragging an entry of the open apps menu onto the top bar MUST
show a dashed drop slot after the pins with the hint "Drop to pin" (a status) and a chip with the
app under the pointer; releasing it there MUST pin the app at the end. With focus on an entry of the
menu, Alt+P MUST pin it, or unpin it when it is pinned. At most 6 apps MAY be pinned: a seventh MUST
NOT be added, the live region MUST say "You can pin up to 6 apps.", and while an app is dragged over
the full bar its chip MUST show the same text. A pin or unpin MUST be said in
a polite live region. The footer MUST read "Drag an app to reorder it or pin it to the top bar." and
"Alt with an arrow key moves, Alt+P pins or unpins."

#### Scenario: Drag an app onto the top bar
@e2e exclude covered by tests/vitest/appMenuPins.spec.js::pins an app dragged onto the bar, with a drop slot and its hint (vitest)
- GIVEN the open apps menu and Files pinned
- WHEN Deck is dragged onto the top bar
- THEN a dashed slot with "Drop to pin" MUST show
- AND after release Deck MUST be pinned after Files

#### Scenario: Pin an app that links to another program
@e2e exclude covered by tests/vitest/appMenuPins.spec.js::pins an app whose navigation entry links to another program, under the id the server knows (vitest)
- GIVEN the navigation entry `integration_openproject` links to `https://openproject.example.org`, an address without `/apps/`
- WHEN the person pins its tile
- THEN the pin is stored as `integration_openproject`, the id of the navigation entry, and leads to that address

#### Scenario: Pin with the keyboard
@e2e exclude covered by tests/vitest/appMenuPins.spec.js::pins and unpins the focused app with Alt+P, says so and saves (vitest)
- GIVEN focus on Mail in the open apps menu
- WHEN Alt+P is pressed
- THEN Mail MUST be pinned and the live region MUST say "Mail pinned to the top bar."

### Requirement: A person unpins an app
Dragging a pinned app off the bar MUST leave its slot as an empty dashed square and show a chip under
the pointer with the hint "Release to remove"; releasing it outside the bar MUST unpin it, releasing it
on the bar MUST keep it. The click that ends a drag MUST NOT open the app. With focus on a pin, Alt+P
MUST unpin it and move focus to the next pin, or to the grid button; Alt with an arrow key MUST move it
one place and the live region MUST say its new place.

#### Scenario: Drag a pin off the bar
@e2e exclude covered by tests/vitest/appMenuPins.spec.js::unpins a pin dragged off the bar, with its hint, and the drag does not open the app (vitest)
- GIVEN Files and Deck pinned
- WHEN Deck is dragged off the bar and released
- THEN only Files MUST be pinned

### Requirement: A person puts the pins in order
A pin dragged along the top bar MUST take the place under the pointer while it is dragged, and MUST keep it when it is
released anywhere on the bar, past the last pin too. The order MUST be saved, the live region MUST say the pin's new
place, and a pin that is not drawn MUST keep its own place. A cancelled drag MUST change nothing.

#### Scenario: Drag a pin to another place
@e2e exclude covered by tests/vitest/appMenuPins.spec.js::moves a pin dragged along the bar, says so and saves the order (vitest)
- GIVEN Files, Deck and Mail pinned
- WHEN Files is dragged past Mail and released on the bar
- THEN the pins MUST be Deck, Mail and Files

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
- THEN `["files", "external-code", "deck", "mail", "talk"]` MUST be stored

#### Scenario: One person's pins are not another's
@e2e exclude covered by tests/Unit/Controller/AppMenuPinsControllerTest.php::testItWritesOnlyTheSignedInUsersKnownApps (phpunit)
- GIVEN a person saves pins
- THEN only that person's user value MUST change

### Requirement: The pins and the bar in OpenProject are the same
For a person who connected their account in the OpenProject integration, whose OpenProject offers
`/api/v3/thematiq_bar`, and whose pins the administrator leaves free, the pins and the bar there MUST be kept the
same. A change here MUST be sent when it is saved; a change there MUST show here on the next page, and when the
person returns to an open one. The first time both lists MUST be joined, the pins here first, at most 6. A pin that bar
cannot hold MUST stay here. When both changed, the pins here win. When OpenProject does not answer, the pins
MUST stay as they are, a page MUST leave it alone for 15 minutes, and a later change or page MUST send what it
missed. Nothing MUST be asked for anyone else.

#### Scenario: A bar changed in OpenProject
@e2e exclude covered by tests/Unit/Service/AppMenuSharedPinsTest.php::testABarChangedInOpenProjectComesBackAndKeepsThePinsItCannotHold (phpunit)
- GIVEN Files and Dashboard pinned and shared, and a bar that cannot hold Dashboard
- WHEN the person makes the bar in OpenProject Mail and Files
- THEN the pins MUST be Mail, Dashboard and Files, and nothing MUST be sent back

#### Scenario: OpenProject does not answer
@e2e exclude covered by tests/Unit/Service/AppMenuSharedPinsTest.php::testWithoutAnAnswerThePinsStayAndTheChangeIsSentLater (phpunit)
- GIVEN shared pins and an OpenProject that is down
- WHEN the person pins Mail
- THEN Mail MUST be pinned
- AND it MUST be sent once OpenProject answers again

### Requirement: The bar in OpenProject shows the person's name here
For a person who connected their account in the OpenProject integration, the display name in Nextcloud MUST be sent to
`/api/v3/thematiq_bar` when the bar there shows another one, also when the administrator fixed the pins. It MUST NOT be
sent to an OpenProject whose answer has no `name`. The name goes one way: nothing MUST change here.

#### Scenario: The name of a person
@e2e exclude covered by tests/Unit/Service/AppMenuSharedPinsTest.php::testTheNameGoesAlongOnceAndOnlyToABarThatKnowsIt (phpunit)
- GIVEN Anna de Vries, whose bar in OpenProject has no name yet
- WHEN she opens a page
- THEN the name MUST be sent once

### Requirement: A link tile can be pinned
A pinned key that is neither a navigation entry nor an external app MUST be drawn as a pin when the menu's groups
hold an app with that id and a local `href` that passes the link-tile address rule.

#### Scenario: Docs pinned as a link tile
@e2e exclude covered by tests/vitest/appMenuPins.spec.js::draws a pin for a grouped app with a local href (a link tile) (vitest)
- GIVEN the menu groups hold `{id: "docs", title: "Docs", href: "/docs/"}` and the person's pins hold `docs`
- WHEN the top bar is drawn
- THEN a pin named Docs leads to `/docs/`

#### Scenario: A grouped app with a remote address is not pinned
@e2e exclude covered by tests/vitest/appMenuPins.spec.js::draws a pin for a grouped app with a local href (a link tile) (vitest)
- GIVEN the menu groups hold `{id: "nowhere", href: "https://example.org/"}` and the pins hold `nowhere`
- WHEN the top bar is drawn
- THEN no pin is drawn for `nowhere`

### Requirement: A set may leave the open app's pin unmarked
When the pin row's computed `--thematiq-pin-current` is `none`, no pin MUST carry `aria-current`. Without it the
open app's pin MUST keep `aria-current="page"`.

#### Scenario: frankendesk on Dossiq's case list
@e2e exclude covered by tests/vitest/appMenuPins.spec.js::draws frankendesk's Dossiq pin on its case list like the other pins, without aria-current (vitest)
- GIVEN the frankendesk set and Dossiq pinned
- WHEN the person opens /apps/dossiq/cases
- THEN the Dossiq pin is drawn like the other pins, without `aria-current`

#### Scenario: another set
@e2e exclude covered by tests/vitest/appMenuPins.spec.js::draws the stored pins after the grid button and leaves out what it cannot link (vitest)
- GIVEN a set that does not set the property
- WHEN the person opens a pinned app
- THEN that app's pin carries `aria-current="page"`
