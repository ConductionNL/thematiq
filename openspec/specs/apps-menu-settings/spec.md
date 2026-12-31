# apps-menu-settings Specification

## Purpose
Menu settings for the workplace apps menu: defaults an administrator sets for everyone, the keys a person sets for themselves, the external apps, and the dialog that edits them, each value checked on the server.

## Requirements

### Requirement: Menu settings are admin defaults with per-user overrides
The apps menu MUST be drawn from these settings, with these shipped values: `style` workplace,
`columns` 4, `rows` 6, `rowsAboveFold` 2, `showCreateButton` true, `showCreateRow` true, `showExternalApps` true, `shape`
round, `tiles` false, `payoff` true, `iconSize` large, `iconColour` brand, and the lists `order`,
`pinned`, `hidden` and `externalApps`, empty. An administrator sets any key for everyone, kept in app
values `thematiq` / `menu.<key>`. A person sets only the personal keys `order`, `pinned`, `hidden`,
`externalApps`, `showCreateButton` and `showCreateRow`, kept in user values with the same names. A person's key MUST win over the
administrator's, and the administrator's over the shipped value, except `externalApps`: the menu
MUST list the administrator's external apps, then the person's own. The order a person saved before
these settings (user value `app_menu_order`) MUST still be read while `menu.order` is absent. The
effective settings MUST be in the `thematiq/app-menu` initial state as `settings`, `order` and `pins`.

#### Scenario: A person's pins win, the theming is the administrator's
@e2e exclude covered by tests/Unit/Service/AppMenuSettingsTest.php::testThePersonsOwnKeysWinAndTheirAppsFollowTheAdministrators (phpunit: with three columns, square items and Files pinned by the administrator, Anna who pinned Deck gets three columns, square items and Deck, and Bob gets Files)
- GIVEN an administrator set 3 columns, square items and Files pinned for everyone
- AND Anna pinned Deck for herself
- THEN Anna's menu MUST have 3 columns, square items and Deck pinned
- AND Bob's menu MUST have Files pinned

#### Scenario: A person turns the Create row back on
@e2e tests/e2e/spec-coverage/apps-menu-person-and-admin.spec.ts
- GIVEN an administrator switched the Create row off for everyone
- AND Anna switched it on for herself
- THEN Anna's apps menu MUST show the Create row
- AND Bob's apps menu MUST NOT show it

### Requirement: Menu settings are checked before they are stored
`POST /apps/thematiq/app-menu/settings` with `{settings}` MUST store only the signed-in person's personal
keys and take no user id; a theming or configuration key MUST be refused with 400 naming it.
`POST /apps/thematiq/app-menu/defaults` MUST be for administrators only. Before anything is stored, every
value MUST be checked: `style` workplace or classic, `shape` round or square, `iconSize` small or large,
`iconColour` brand or neutral, `columns` 2 to 5, `rows` and `rowsAboveFold` 1 to 12, the switches true
or false, `order`, `pinned` and `hidden` lists of keys of entries the person can see, at most 5 pinned.
An unknown key or a value outside its rule MUST refuse the whole save with 400 naming the setting, and
nothing MUST be stored. A key sent as null MUST follow the default again.

#### Scenario: A person may not change the theming
@e2e exclude a request the page never sends: the settings form offers no such value, so only a hand-made request reaches this refusal; proven by PHPUnit tests/Unit/Controller/AppMenuSettingsControllerTest.php (testAPersonSavesOnlyTheirOwnKeys)
- GIVEN a person who is not an administrator
- WHEN they send `{columns: 3}`
- THEN the answer MUST be 400 naming `columns` and nothing MUST change

### Requirement: Reset to default
`DELETE /apps/thematiq/app-menu/settings` MUST remove the signed-in person's personal keys, including
the order kept before these settings, so the administrator's values apply again.
`DELETE /apps/thematiq/app-menu/defaults` MUST be for administrators only and MUST remove every
`menu.<key>` app value, so the shipped values apply again. The dialog's Reset to default MUST ask for a
confirmation first and then call the endpoint of the chosen scope.

#### Scenario: A person resets their menu items
@e2e tests/e2e/spec-coverage/apps-menu-person-and-admin.spec.ts
- GIVEN Anna pinned nothing for herself while the administrator pinned Deck
- WHEN she resets
- THEN Deck MUST be pinned in her menu again

### Requirement: The external apps of the admin page move into the menu settings
The external apps an administrator gave an address on the admin page (app values `external_apps`,
`openproject_url`, `openproject_modules`) MUST move once into the administrator's
`menu.externalApps`, after any app already there, each with its title, payoff, address and icon and
with the same menu key (`external-openproject-work_packages`, `external-wiki`), so a person's order,
pins and hidden apps still name it. OpenProject's work packages, Gantt charts, boards and meetings and
XWiki MUST take the icons the AppMenu board draws for them. The old values MUST be removed and a marker
(`menu.externalAppsMigrated`) set, so the move runs once and a later reset of the defaults does not
bring them back. The move MUST run on the first page that draws the menu and when Menu settings opens, so it
needs no upgrade. The admin page MUST no longer edit external apps: its block points to
Menu settings, and its endpoints `/settings/external-apps` and `/settings/openproject` are gone.

#### Scenario: The demo's OpenProject and XWiki move
@e2e exclude covered by tests/Unit/Service/AppMenuLegacyExternalAppsTest.php::testTheAdminPageAppsMoveOnceAndKeepTheirKeys (phpunit)
- GIVEN OpenProject at `http://localhost:8077` and XWiki at `http://localhost:8078` on the admin page
- WHEN the menu is drawn
- THEN Menu settings MUST list Work packages, Gantt charts, Boards, Meetings and XWiki with edit and delete
- AND the admin page values MUST be gone

### Requirement: External apps are checked on the server
An external app MUST be `{id, title, payoff, url, icon, visible, order}`: an id of lower case letters,
digits, `_` and `-`, a title of 1 to 60 characters without markup, a payoff of at most 80, an `https`
address with a host and without user info (plain `http` only on this machine's loopback address,
localhost, 127.x or ::1, where a development or demo service runs without TLS), and an icon that is
`{library: <name>}` or `{upload: <id>}` of an uploaded icon. The dialog offers the 16 library icons;
the icons the AppMenu boards draw for the moved apps, and the admin page's own line icons, are
accepted too. One
app that is not allowed MUST refuse the save. The menu MUST draw a visible external app as a link with
`target="_blank"`, `rel="noopener noreferrer"` and the hidden text "(opens in a new tab)". An uploaded
icon MUST be a PNG or an SVG without script, event handlers or foreign objects, at most 100 kB, sent to
`POST /apps/thematiq/app-menu/icons` and served at `GET /apps/thematiq/app-menu/icons/{id}` to signed-in
people with `Content-Security-Policy: default-src 'none'` and `X-Content-Type-Options: nosniff`.

#### Scenario: An http address is refused
@e2e exclude covered by tests/Unit/Controller/AppMenuSettingsControllerTest.php::testAPersonSavesOnlyTheirOwnKeys (phpunit)
- GIVEN an external app with the address `http://intranet.example.org`
- WHEN it is saved
- THEN the answer MUST be 400 naming `externalApps`

#### Scenario: An SVG with script is refused
@e2e exclude covered by tests/Unit/Service/AppMenuIconsTest.php::testWhatMayNotRunOrIsTooLargeIsRefused (phpunit)
- GIVEN an SVG icon with a script element
- WHEN it is uploaded
- THEN it MUST NOT be stored

### Requirement: The menu is drawn from the settings
The open menu MUST show `columns` entries per row and `columns` times `rowsAboveFold` entries before the
fold toggle, which reads "More" and, unfolded, "Fewer"; past `rows` rows the unfolded menu MUST
scroll. `shape` square MUST give the icons a rounded square, `tiles` MUST give every entry a tile,
`iconSize` small MUST draw 32 px icons and large 40 px. With `iconColour` brand the organisation's work
apps, the apps of the menu's first section, MUST take the brand's light wash and every other app,
external apps included, the grey chip; `neutral` MUST draw every app grey. An entry MUST be 68 px high
(12 px by 6 px padding round a 44 px content box), as the AppMenuAll board measures. With `payoff` off no entry shows its second line; hidden entries MUST NOT show; with
`showExternalApps` off the external apps MUST NOT show; with `showCreateRow` off the Create row MUST
NOT show; with `showCreateRow` and `showCreateButton` both off the templates API MUST NOT be asked. A value the menu cannot use MUST fall back to its
shipped value or the nearest allowed number. The footer MUST show a gear button "Menu settings" with
`aria-haspopup="dialog"` in place of the Manage apps link. The Zuiddrecht set MUST give the Nextcloud
apps their payoff too.

#### Scenario: Four columns of two rows
@e2e tests/e2e/spec-coverage/apps-menu-person-and-admin.spec.ts
- GIVEN the shipped settings
- WHEN the apps menu opens
- THEN 8 entries MUST show before More

### Requirement: The classic style leaves Nextcloud's apps menu alone
With the effective `style` classic, the workplace header MUST NOT load css/app-menu.css or arrange the
menu, so a person gets Nextcloud's apps menu as it ships. A person who is not an administrator MUST get
no menu state and no script. An administrator MUST get one row with the gear at the end of Nextcloud's
menu, so the style can be set back; only the dialog's script and stylesheet load for that.

#### Scenario: A person on the classic menu
@e2e exclude covered by tests/Unit/Service/AppMenuServiceTest.php::testTheClassicStyleLeavesTheMenuAlone (phpunit: a person who is not an administrator gets no state, no script and no menu stylesheet; an administrator gets the script only)
- GIVEN the administrator chose the classic menu for everyone
- WHEN a person who is not an administrator opens a page
- THEN the apps menu script and stylesheet MUST NOT load

### Requirement: The Menu settings dialog
The gear MUST open a modal dialog titled "Menu settings", in its own file, with a close button, a
`tablist` of Menu items, Configuration and, for an administrator choosing For everyone, Theming; the
tabs MUST use roving tabindex with the arrow keys, Home and End, and every tab MUST control its
`tabpanel`. An administrator MUST get a `radiogroup` For everyone / Only for me with its help text; a
person gets Only for me alone. The scope `radiogroup` and the tabs MUST stay in a band under the title;
only the tab panel below them scrolls. Menu items MUST list the apps in the scope's order, each with a drag
handle, Move up and Move down buttons named after the app, Alt with Arrow up or down, a pin toggle
(`aria-pressed`, disabled at 5 pins for an unpinned app) and a show switch (`role="switch"`), and the
external apps with up, down, show, edit and delete, and Add external app. The Add or Edit external app
dialog MUST have labelled fields for Title, Payoff and URL with help text, mark a wrong field with
`aria-invalid` and say why, offer the icon library as a keyboard `radiogroup` and an upload, show a
preview, and say that an external app always opens in a new tab. Configuration MUST have the menu style,
labelled steppers for columns (2 to 5), rows and rows above More with help text, a preview of the
grid, the section switches "Create button in the top bar" (`showCreateButton`), "Create row in the apps
menu" (`showCreateRow`) and the external apps switch, and for an administrator the Manage apps link with
"Admins only"; for a person in Only for me its controls MUST be disabled with the note that the
administrator sets them, except the two create switches, which stay editable and are saved as the
person's own keys.
Theming MUST have the shape, the tiles and payoff switches, the icon size as a `radiogroup` beside its
name, the icon colour as two inline radios with a swatch, and a preview of four items beside them with
a sentence built from the settings ("Round, large icons in the brand colour, with payoff and without
tiles."). The scope help MUST sit beside the For everyone / Only for me switch. The footer MUST have Reset to default, Cancel and Save. Save MUST
send the person's changed personal keys, or for For everyone every setting; Reset MUST ask first, then
clear the person's keys or restore the shipped defaults. After a save or reset the page MUST reload;
on a failure the dialog MUST say so in an alert. Closing MUST give focus back to the gear.

#### Scenario: A person pins an app in the dialog
@e2e exclude covered by tests/vitest/menuSettingsDialog.spec.js::orders, pins and hides apps, and a person saves only what they changed (vitest)
- GIVEN a person opens Menu settings
- WHEN they pin Calendar, hide Notes and press Save
- THEN `POST /apps/thematiq/app-menu/settings` MUST carry `pinned`, `hidden` and `order` only

#### Scenario: An external app needs an https address
@e2e exclude covered by tests/vitest/menuSettingsDialog.spec.js::'adds an external app after checking its title and https address' (vitest)
- GIVEN the Add external app dialog with the address `http://intranet.example.org`
- WHEN Add is pressed
- THEN the URL field MUST be marked invalid and the app MUST NOT be added

### Requirement: Menu settings offers to replay the tour (REQ-TQWT-008)

The footer of the Menu settings dialog MUST have a "Replay walkthrough" button between Reset to default
and Cancel, for every person and for an administrator in either scope. It MUST close the dialog without
saving, asking first when there are unsaved changes, then open the apps menu and start the apps menu
tour at its first step, running every step. With the classic menu style the button MUST NOT be drawn,
because there is no workplace menu to tour.

Boards: TqMenuTourReplay, AppMenuSettings.

#### Scenario: Replay from Menu settings
@e2e tests/e2e/spec-coverage/apps-menu-walkthrough.spec.ts
- GIVEN a person who finished the tour opens Menu settings
- WHEN they press "Replay walkthrough"
- THEN the dialog MUST close, the apps menu MUST open and the tour MUST start at the open step

#### Scenario: Unsaved changes are not lost without asking
@e2e exclude covered by tests/vitest/menuSettingsDialog.spec.js::asks before dropping unsaved changes, and stays when the answer is no (vitest)
- GIVEN Menu settings with an app pinned and not yet saved
- WHEN "Replay walkthrough" is pressed
- THEN the dialog MUST ask whether to drop the changes before it closes

### Requirement: The Create button and the Create row switch on and off independently (REQ-TQQT-001)
The menu settings MUST have two switches for the quick actions, both shipped on: `showCreateButton`,
the Quick add button with the plus before the bell in the top bar, and `showCreateRow`, the Create row
at the bottom of the apps menu, above the footer. Neither MUST depend on the other, so a person can
have both, either or neither. An administrator sets the default for everyone; a person MAY set either
switch for themselves, and their value MUST win. `POST /apps/thematiq/app-menu/settings` MUST accept
both as personal keys, true or false, and null MUST follow the administrator's value again. The Create
button, when on, MUST be on every page with the workplace top bar, the same on every app.

Boards: AppMenuQuickActions, AppMenuConfiguration, MlInbox, ClWeek, TbBoard.

#### Scenario: Both on
@e2e tests/e2e/spec-coverage/quick-actions-toggles.spec.ts
- GIVEN `showCreateButton` and `showCreateRow` are on for Anna
- WHEN Anna opens Files and then the apps menu
- THEN "Quick add" MUST stand before the bell
- AND the apps menu MUST show the Create row above its footer

#### Scenario: Only the Create button
@e2e exclude covered by tests/vitest/appMenuCreate.spec.js::'shares the Create actions with the row switched off, and draws no row' (vitest)
- GIVEN `showCreateButton` is on and `showCreateRow` is off for Anna
- WHEN Anna opens Files and then the apps menu
- THEN "Quick add" MUST stand before the bell and list the Create actions
- AND the apps menu MUST NOT show the Create row

#### Scenario: Only the Create row
@e2e exclude covered by tests/vitest/appMenuCreate.spec.js::'shares the Create actions for the row with the button switched off' (vitest)
- GIVEN `showCreateButton` is off and `showCreateRow` is on for Anna
- WHEN Anna opens Files and then the apps menu
- THEN no Quick add button MUST be drawn
- AND the apps menu MUST show the Create row above its footer

#### Scenario: Neither
@e2e exclude covered by tests/vitest/appMenuCreate.spec.js::'shares nothing, draws no row and asks nothing with both switched off' (vitest)
- GIVEN `showCreateButton` and `showCreateRow` are off for Anna
- WHEN Anna opens Files and then the apps menu
- THEN no Quick add button MUST be drawn and the apps menu MUST NOT show the Create row
- AND the templates API MUST NOT be asked

#### Scenario: A person's switch wins over the administrator's default
@e2e exclude covered in part by tests/Unit/Service/AppMenuSettingsTest.php::testAPersonsCreateSwitchesWinOverTheAdministrators (phpunit: with the administrator's create switches off, Anna's own on wins and Bob's stays off); that the Quick add button is drawn on every page for Anna is not asserted there
- GIVEN the administrator switched the Create button off for everyone
- AND Anna switched it on for herself in Menu settings
- THEN Anna MUST get the Quick add button on every page and Bob MUST NOT

### Requirement: The former create switch moves into the two new switches (REQ-TQQT-002)
`showCreateActions` MUST no longer be a menu setting. An administrator's stored app value
`menu.showCreateActions` MUST move once into `menu.showCreateButton` and `menu.showCreateRow`, each only
where that key is not stored yet, and MUST then be removed. The move MUST run on the first page that
draws the menu and when Menu settings opens, so it needs no upgrade step, as the external apps move
does. No user value of `showCreateActions` exists, because it was never a personal key. A save that
still sends `showCreateActions` to `POST /apps/thematiq/app-menu/defaults`, as an older setup wizard
does, MUST be read as the same value for both new keys and MUST NOT store the old key. The first-time
setup MUST send the two new keys.

#### Scenario: An administrator who switched create actions off keeps both off
@e2e exclude a stored-value migration with no page of its own: the former switch is rewritten when the menu is read; proven by PHPUnit tests/Unit/Service/AppMenuSettingsTest.php (testTheFormerCreateSwitchMovesIntoBothNewSwitches)
- GIVEN the app value `menu.showCreateActions` is false
- WHEN the menu is drawn
- THEN `menu.showCreateButton` and `menu.showCreateRow` MUST be false
- AND `menu.showCreateActions` MUST be gone

#### Scenario: The old key on a save sets both
@e2e exclude a request the page never sends: the retired showCreateActions key reaches the server only from an old client; proven by PHPUnit tests/Unit/Service/AppMenuSettingsTest.php (testTheFormerCreateSwitchOnASaveSetsBoth)
- GIVEN an administrator
- WHEN `{showCreateActions: false}` is sent to `POST /apps/thematiq/app-menu/defaults`
- THEN `menu.showCreateButton` and `menu.showCreateRow` MUST be false and `menu.showCreateActions` MUST NOT be stored

### Requirement: The administrator sets the defaults on thematiq's admin page (REQ-TQQT-003)
The Menu card of the Layout and options panel on thematiq's admin page MUST show the two switches,
"Create button in the top bar" and "Create row in the apps menu", each with its help text and
`role="switch"`, checked from the administrator's values. A toggle MUST wait in the preview and the
changes in this session until Save in the panel's header (REQ-ASET-105); Save MUST then send each
toggled switch through `POST /apps/thematiq/app-menu/defaults` with only that key, say "Saved" in the
page's polite live region, and on a failure say why in an alert and set the switch back. A note under the switches MUST
say that people can change both for themselves in Menu settings. With the classic menu style both
switches MUST be disabled with the note "Only with the workplace menu." The changes MUST be listed among
the changes in this session, as the panel's other options are.

Boards: TqLayout.

#### Scenario: The administrator switches the Create row off for everyone
@e2e tests/e2e/spec-coverage/quick-actions-toggles.spec.ts
- GIVEN an administrator on Layout and options with both create switches on
- WHEN they switch "Create row in the apps menu" off
- THEN the app value `menu.showCreateRow` MUST still be true
- WHEN they press Save in the header
- THEN the app value `menu.showCreateRow` MUST be false
- AND a person without their own value MUST get no Create row in the apps menu

#### Scenario: The classic menu disables the switches
@e2e tests/e2e/spec-coverage/apps-menu-classic-admin-switches.spec.ts
- GIVEN the administrator chose the classic menu for everyone
- WHEN they open Layout and options
- THEN both create switches MUST be disabled with "Only with the workplace menu."

### Requirement: The shape applies to every icon of the apps menu and the top bar (REQ-TQMS-001)
With the workplace menu style, the effective `shape` MUST apply to every icon background of the apps
menu and every icon button of the top bar, on every page. With `shape` square each of them MUST take a
rounded square with the radius of the menu's app icons, `--border-radius-element`: in the apps menu
the app entries, the Create row's icons and its More, and the external apps; in the top bar the
Create button, the bell, the contacts menu, the person's menu, every other icon-only button or
header menu trigger at the end of the bar, the apps menu button and the pins; and the marks of the
Create button's menu and the chip of a pin being dragged. A top bar button MUST draw its hover,
focus-visible, active and open background in that shape, and the bell and the contacts menu MUST
draw that background in the hover colour, as the Create button does, where Nextcloud draws none. With
`shape` round each MUST keep the radius
it has without this requirement. The search field and every avatar MUST keep their own shape. The
script of the apps menu MUST write the checked shape on the page root as `data-thematiq-shape`, so the
rules of the bar can read it; with the classic menu style it MUST NOT write it.

#### Scenario: Square buttons in the bar
@e2e tests/e2e/spec-coverage/header-buttons-follow-shape.spec.ts
- GIVEN the administrator set the shape to square for everyone, on the Zuiddrecht set
- WHEN a person rests the pointer on the bell
- THEN its hover background MUST have the radius of `--border-radius-element`
- AND the contacts menu's and the Create button's hover backgrounds MUST have the same radius

#### Scenario: The contacts menu shows its hover
@e2e tests/e2e/spec-coverage/header-buttons-follow-shape.spec.ts
- GIVEN the workplace menu style, in either shape
- WHEN a person rests the pointer on the contacts menu
- THEN it MUST show the hover background of the bar's other icon buttons

#### Scenario: Square icons everywhere in the menu
@e2e tests/e2e/spec-coverage/header-buttons-follow-shape.spec.ts
- GIVEN the administrator set the shape to square for everyone, on the Zuiddrecht set
- WHEN a person opens the apps menu
- THEN every app icon, every icon of the Create row, More included, and every external app's icon MUST
  have the radius of `--border-radius-element`

#### Scenario: Round again
@e2e tests/e2e/spec-coverage/header-buttons-follow-shape.spec.ts
- GIVEN the administrator set the shape back to round
- WHEN a person rests the pointer on the bell and on the Create button
- THEN their hover backgrounds MUST be round, as before this requirement

#### Scenario: The page root carries the shape
@e2e exclude covered by tests/vitest/appMenuSettings.spec.js::puts round on the page root when the shape is not an allowed one (vitest)
- GIVEN effective settings with `shape` set to a value that is not allowed
- WHEN the apps menu script starts
- THEN the page root MUST carry `data-thematiq-shape="round"`

#### Scenario: The classic style leaves the bar alone
@e2e tests/e2e/spec-coverage/apps-menu-person-and-admin.spec.ts
- GIVEN the classic menu style
- WHEN the apps menu script starts
- THEN the page root MUST NOT carry `data-thematiq-shape`

### Requirement: The contacts menu in the top bar switches off for a person (REQ-TQCM-001)
The menu settings MUST have the switch `showContactsMenu`, shipped true, for Nextcloud's contacts menu
in the top bar: the workplace top bar and Nextcloud's own header. It is a personal key, like `showCreateButton`: an administrator sets the
default for everyone in app value `thematiq` / `menu.showContactsMenu`, a person MAY set it for
themselves in user value `menu.showContactsMenu`, and the person's value MUST win.
`POST /apps/thematiq/app-menu/settings` MUST accept it, true or false, and null MUST follow the
administrator's value again. With the effective value off, the contacts menu button MUST NOT be in the
top bar on any page: it MUST NOT be displayed, MUST NOT be focusable and MUST NOT be in the
accessibility tree, and it MUST NOT show first and disappear after. The Contacts app MUST stay
reachable. It MUST work with the workplace and the classic menu style alike. In Menu settings, tab
Configuration, the switch "Contacts button in the top bar" (`role="switch"`, with its help text) MUST
follow the create switches and stay editable in Only for me, saved as the person's own key.

Boards: AppMenuConfiguration, AppMenu.

#### Scenario: A person switches the contacts menu off
@e2e tests/e2e/spec-coverage/top-bar-contacts-switch.spec.ts
- GIVEN `showContactsMenu` is off for Anna
- WHEN Anna opens Files
- THEN the top bar MUST have no contacts menu button
- AND pressing Tab from the bell MUST move focus to the next control after it, not to a contacts menu
- AND the Contacts app MUST still open from the apps menu

#### Scenario: On by default
@e2e tests/e2e/spec-coverage/top-bar-contacts-switch.spec.ts
- GIVEN no `showContactsMenu` is stored for anyone
- WHEN Anna opens Files
- THEN the contacts menu button MUST stand after the bell in the top bar

#### Scenario: A person's switch wins over the administrator's default (contacts menu in the top bar switches off for)
@e2e exclude covered by tests/Unit/Service/AppMenuSettingsTest.php::testAPersonsContactsMenuSwitchWinsOverTheAdministrators (phpunit)
- GIVEN the administrator switched the contacts menu off for everyone
- AND Anna switched it on for herself in Menu settings
- THEN Anna's top bar MUST have the contacts menu and Bob's MUST NOT

#### Scenario: The stylesheet comes only with the switch off
@e2e exclude covered by tests/Unit/Service/AppMenuServiceTest.php::testTheContactsMenuStylesheetLoadsOnlyWhenSwitchedOff (phpunit)
- GIVEN the effective `showContactsMenu` is off
- WHEN a page with the workplace top bar is drawn
- THEN `css/top-bar-no-contacts.css` MUST be added, and with it on MUST NOT

#### Scenario: The classic header loses the button too
@e2e tests/e2e/spec-coverage/apps-menu-person-and-admin.spec.ts
- GIVEN the classic menu style and `showContactsMenu` off for everyone
- WHEN a person who is not an administrator opens Files
- THEN Nextcloud's header MUST have no contacts menu button
- AND the apps menu script MUST still not load

#### Scenario: A person switches it in Menu settings
@e2e exclude covered by tests/vitest/menuSettingsDialog.spec.js::the contacts menu switch is editable in Only for me and saved as a personal key (vitest)
- GIVEN a person in Menu settings, Only for me, tab Configuration
- WHEN they switch "Contacts button in the top bar" off and press Save
- THEN `POST /apps/thematiq/app-menu/settings` MUST carry `showContactsMenu: false`

### Requirement: The administrator sets the contacts menu default on thematiq's admin page (REQ-TQCM-002)
The Menu card of the Layout and options panel on thematiq's admin page MUST show "Contacts button in
the top bar" after the create switches, with its help text and `role="switch"`, checked from the
administrator's value. A toggle MUST wait in the preview until Save in the panel's header
(REQ-ASET-105); Save MUST then send it through `POST /apps/thematiq/app-menu/defaults` with only that
key, say "Saved" in the page's polite live region, and on a failure say why in an alert and set the
switch back. The note under the switches MUST say that people can change these for
themselves in Menu settings. With the classic menu style the switch MUST stay enabled, because it
works there too. The change MUST be listed among the changes in this session.

Boards: TqLayout.

#### Scenario: The administrator switches the contacts menu off for everyone
@e2e tests/e2e/spec-coverage/top-bar-contacts-switch.spec.ts
- GIVEN an administrator on Layout and options with the contacts menu switch on
- WHEN they switch "Contacts button in the top bar" off and press Save in the header
- THEN the app value `menu.showContactsMenu` MUST be false
- AND a person without their own value MUST get no contacts menu button in the top bar

#### Scenario: The switch stays enabled with the classic menu
@e2e tests/e2e/spec-coverage/apps-menu-classic-admin-switches.spec.ts
- GIVEN the administrator chose the classic menu for everyone
- WHEN they open Layout and options
- THEN the create switches MUST be disabled and the contacts button switch MUST NOT

### Requirement: Show titles is a Theming choice of the administrator (REQ-TQMT-001)
The menu settings MUST have the switch `titles`, shipped true, checked as true or false like the other
switches, with null following the default again. It is a Theming key, like `shape`, `tiles`, `payoff`,
`iconSize` and `iconColour`: an administrator sets it for everyone in app value `thematiq` /
`menu.titles` through `POST /apps/thematiq/app-menu/defaults`, and it MUST NOT be a personal key, so
`POST /apps/thematiq/app-menu/settings` MUST refuse it with 400 naming `titles`. The effective value
MUST be in the `thematiq/app-menu` initial state under `settings`. `DELETE /apps/thematiq/app-menu/defaults`
MUST remove it with the other `menu.<key>` values. With the classic menu style it MUST have no effect.

Boards: AppMenuTheming.

#### Scenario: Titles are on unless the administrator switches them off
@e2e tests/e2e/spec-coverage/apps-menu-titles-default.spec.ts
- GIVEN no `menu.titles` is stored
- THEN the effective `titles` MUST be true
- AND after an administrator stores `{titles: false}` for everyone it MUST be false for every person

#### Scenario: A person may not switch titles off for themselves
@e2e exclude a request the page never sends: the settings form offers no such value, so only a hand-made request reaches this refusal; proven by PHPUnit tests/Unit/Controller/AppMenuSettingsControllerTest.php (testAPersonsTitlesAreRefused)
- GIVEN a person who is not an administrator
- WHEN they send `{titles: false}` to `POST /apps/thematiq/app-menu/settings`
- THEN the answer MUST be 400 naming `titles` and nothing MUST change

#### Scenario: A value that is not a switch is refused
@e2e exclude a request the page never sends: the settings form offers no such value, so only a hand-made request reaches this refusal; proven by PHPUnit tests/Unit/Service/AppMenuSettingsTest.php (testTitlesAndTopBarTitlesAreTheAdministratorsSwitches)
- GIVEN an administrator
- WHEN they send `{titles: "no"}` to `POST /apps/thematiq/app-menu/defaults`
- THEN the answer MUST be 400 naming `titles` and nothing MUST be stored

### Requirement: With titles off the apps menu shows icons only (REQ-TQMT-002)
With the effective `titles` off, every app entry of the workplace apps menu MUST show its icon without
its visible name, in every section: the Nextcloud apps, the Create row's create chips and the external
apps. The pinned apps in the top bar follow `topBarTitles` instead (REQ-TQMT-006). Headings ("Apps", "Create", the external apps heading)
and the fold toggles (More, Fewer, the Create row's More) MUST keep their text. With titles off no
payoff MUST be drawn, whatever `payoff` holds. Each icon-only entry MUST keep the app's name as its
accessible name (`aria-label`); an external app's MUST end with "(opens in a new tab)". The entry MUST
keep its drag, Alt with an arrow key and Alt+P behaviour, and the live region MUST still name the app.
With titles on the menu MUST be drawn as before this change.

Boards: AppMenuWithoutTitles, AppMenuAll.

#### Scenario: The administrator switches titles off
@e2e tests/e2e/spec-coverage/apps-menu-show-titles.spec.ts
- GIVEN the administrator stored `{titles: false}` for everyone
- WHEN a person opens the apps menu
- THEN no Nextcloud app, create chip or external app MUST show its name or payoff as text
- AND the Files entry MUST have the accessible name "Files"
- AND the headings "Apps" and "Create" and the More toggle MUST still show their text

#### Scenario: An icon-only external app says it opens in a new tab
@e2e exclude covered by tests/vitest/appMenuTitles.spec.js::names an external app with its new tab note, and shows only its title in the tooltip (vitest)
- GIVEN titles off and the external app XWiki
- WHEN the apps menu opens
- THEN the XWiki link MUST have the accessible name "XWiki (opens in a new tab)"

#### Scenario: Pinning still names the app
@e2e exclude covered by tests/vitest/appMenuTitles.spec.js::still names the app when Alt+P pins an icon-only entry (vitest)
- GIVEN titles off and focus on Mail in the open apps menu
- WHEN Alt+P is pressed
- THEN the live region MUST say "Mail pinned to the top bar."

### Requirement: An icon-only entry shows its name as a tooltip on hover and focus (REQ-TQMT-003)
With titles off, an app entry of the apps menu MUST show a tooltip (`role="tooltip"`) with its name
when the pointer rests on it and at once when it receives keyboard focus. With `topBarTitles` off, a
pinned app in the top bar MUST show the same tooltip, under the pin. The tooltip MUST NOT be referenced by
`aria-describedby`, because it repeats the accessible name. It MUST stay while the pointer is on the
entry or on the tooltip and while the entry has focus, and MUST hide when both leave, when a drag
starts and when the menu closes. Escape MUST hide a showing tooltip without moving focus and without
closing the menu; Escape with no tooltip showing MUST act as before. The tooltip MUST NOT cover the
focused entry or its focus ring, and its text MUST have a contrast of at least 4.5:1 in light and dark
mode. An icon-only entry or pin MUST keep its visible focus ring (WCAG 2.2 AA, 1.4.13, 2.4.7, 2.4.11).

Boards: AppMenuWithoutTitles, AppMenuPin.

#### Scenario: Keyboard focus shows the name
@e2e tests/e2e/spec-coverage/apps-menu-show-titles.spec.ts
- GIVEN titles off and the open apps menu
- WHEN the person moves focus to Calendar with the keyboard
- THEN a tooltip reading "Calendar" MUST be visible
- AND Calendar MUST show a visible focus ring

#### Scenario: Escape dismisses the tooltip and keeps the menu open
@e2e tests/e2e/spec-coverage/apps-menu-show-titles.spec.ts
- GIVEN titles off and a tooltip showing on the focused Calendar entry
- WHEN Escape is pressed
- THEN the tooltip MUST be hidden
- AND the apps menu MUST still be open with focus on Calendar

#### Scenario: A pin shows its name on focus
@e2e tests/e2e/spec-coverage/apps-menu-show-titles.spec.ts
- GIVEN `topBarTitles` off and Deck pinned
- WHEN the person moves focus to the Deck pin with the keyboard
- THEN a tooltip reading "Deck" MUST be visible under the pin
- AND the pin MUST show a visible focus ring

#### Scenario: The tooltip can be hovered
@e2e tests/e2e/spec-coverage/apps-menu-show-titles.spec.ts
- GIVEN titles off and a tooltip showing on hover over Deck
- WHEN the pointer moves from Deck onto the tooltip
- THEN the tooltip MUST stay visible

### Requirement: Menu settings and the setup wizard offer Show titles (REQ-TQMT-004)
The Theming tab of Menu settings MUST have the switch "Show titles" (`role="switch"`, with its help
text) after "Show items as tiles", then "Show titles in the top bar" (REQ-TQMT-005), then "Show
payoff". While Show titles is off, Show payoff MUST be disabled
with the note "Only with Show titles." and keep its value, and Save MUST store that value unchanged.
The preview MUST draw its items without names and without payoff while titles is off, and its sentence
MUST say "without titles" in place of the payoff part ("Round, large icons in the brand colour, without
titles and without tiles."). Reset to default for everyone MUST bring titles back on. The apps menu step
of the setup wizard offers Show payoff, so it MUST also offer "Show titles" before it, with Show payoff
disabled while titles is off, and Apply MUST store `menu.titles` as the administrator's default.

Boards: AppMenuTheming, TqSetupAppMenu.

#### Scenario: The administrator switches titles off in Menu settings
@e2e tests/e2e/spec-coverage/apps-menu-show-titles.spec.ts
- GIVEN an administrator in Menu settings, For everyone, tab Theming
- WHEN they switch "Show titles" off
- THEN "Show payoff" MUST be disabled with "Only with Show titles."
- AND the preview MUST show its four items without names
- AND after Save the app value `menu.titles` MUST be false and `menu.payoff` MUST keep its value

#### Scenario: Switching titles back on brings the payoff back
@e2e exclude covered by tests/vitest/menuSettingsDialog.spec.js::brings the payoff back when Show titles is switched on again, and saves both on (vitest)
- GIVEN titles off and payoff on for everyone
- WHEN the administrator switches "Show titles" on and saves
- THEN the apps menu MUST show names and payoffs again

#### Scenario: The setup wizard stores titles
@e2e exclude covered by tests/Unit/Service/SetupActionsTest.php::testTheWizardStoresShowTitles (phpunit)
- GIVEN the apps menu step of the setup wizard with the thematiq apps menu on
- WHEN the administrator switches "Show titles" off and presses Apply
- THEN `menu.titles` MUST be false for everyone

### Requirement: Show titles in the top bar is a Theming choice of the administrator (REQ-TQMT-005)
The menu settings MUST have the switch `topBarTitles`, shipped false, checked as true or false like
the other switches. It is a Theming key, like `titles`: an administrator sets it for everyone in app
value `thematiq` / `menu.topBarTitles` through `POST /apps/thematiq/app-menu/defaults`, and
`POST /apps/thematiq/app-menu/settings` MUST refuse it with 400 naming `topBarTitles`. It is separate
from `titles`: `titles` is about the entries of the open apps menu, `topBarTitles` about the top bar.
It replaces the admin page's former option "Show text labels in app menu (hide icons)" (menu-labels):
the former app value `show_menu_labels` MUST move into it once, and until then MUST be read while
`menu.topBarTitles` is absent. The OCS capability field `showMenuLabels` and the configuration bundle
key `showMenuLabels` MUST carry its value, so they keep their names; importing a bundle or restoring a
theme version with `showMenuLabels` MUST set `menu.topBarTitles`. It is set in two places, both for
administrators only: Menu settings, For everyone, tab Theming, as the switch "Show titles in the top
bar" (`role="switch"`, with its help text) directly under "Show titles"; and the admin page, Layout and
options, Menu card, in place of the former option. It does not depend on `titles` and does not
disable Show payoff. Save with For everyone MUST send it with the other settings.

Boards: AppMenuTheming, TqLayout.

#### Scenario: Titles in the top bar are off unless the administrator switches them on
@e2e tests/e2e/spec-coverage/apps-menu-top-bar-titles-default.spec.ts
- GIVEN neither `menu.topBarTitles` nor `show_menu_labels` is stored
- THEN the effective `topBarTitles` MUST be false

#### Scenario: An instance that had text labels keeps them
@e2e exclude a repair step on upgrade; proven by tests/Unit/Repair/MigrateMenuLabelsToTopBarTitlesTest.php (testTheOlderValueMovesOnceAndGoes)
- GIVEN the app value `show_menu_labels` is `'1'`
- WHEN thematiq is upgraded
- THEN `menu.topBarTitles` MUST be true and `show_menu_labels` MUST be gone

#### Scenario: The administrator switches titles in the top bar on in Menu settings
@e2e exclude covered by tests/vitest/menuSettingsDialog.spec.js::places Show titles after the tiles and Show titles in the top bar under it, disables Show payoff without titles and keeps its value (vitest)
- GIVEN an administrator in Menu settings, For everyone, tab Theming
- WHEN they switch "Show titles in the top bar" on and press Save
- THEN `POST /apps/thematiq/app-menu/defaults` MUST carry `topBarTitles: true`
- AND "Show payoff" MUST stay as it was

#### Scenario: A person may not set titles in the top bar
@e2e exclude a request the page never sends: the settings form offers no such value, so only a hand-made request reaches this refusal; proven by PHPUnit tests/Unit/Controller/AppMenuSettingsControllerTest.php (testAPersonsTitlesAreRefused)
- GIVEN a person who is not an administrator
- WHEN they send `{topBarTitles: true}` to `POST /apps/thematiq/app-menu/settings`
- THEN the answer MUST be 400 naming `topBarTitles` and nothing MUST change

### Requirement: With titles in the top bar on, pinned apps show their names (REQ-TQMT-006)
With the effective `topBarTitles` on, each pinned app in the workplace top bar MUST show the app's name
next to its icon, in the bar's text style. The visible name is then the pin's accessible name, and
the pin MUST NOT show the name tooltip of REQ-TQMT-003. A name that does not fit the pin's maximum
width MUST be cut off with an ellipsis, and only then MUST the tooltip show the full name. Pinning,
unpinning, moving a pin and the "Drop to pin" slot MUST work as with icons only. With `topBarTitles`
off the pins stay icon-only with the tooltip. On a page that shows Nextcloud's own apps menu, with the
classic style or a house style without the workplace top bar, `topBarTitles` on MUST give Nextcloud's
menu its names, as the former option did (menu-labels).

Boards: AppMenuBarTitles, AppMenuPin, TqLayout.

#### Scenario: Pins show their names
@e2e tests/e2e/spec-coverage/apps-menu-show-titles.spec.ts
- GIVEN the administrator switched "Show titles in the top bar" on and Anna pinned Files and Deck
- WHEN Anna opens Files
- THEN the Files and Deck pins MUST show "Files" and "Deck" next to their icons
- AND focusing the Deck pin MUST NOT show a tooltip

#### Scenario: The classic menu keeps its text labels
@e2e exclude covered by tests/Unit/Service/CssInjectionServiceTest.php::testMenuLabelsLoadWithTheClassicMenuStyleUnderTheWorkplaceHeader (phpunit) and tests/vitest/menuLabelsWaffle.spec.js::keeps every grid tile label visible, matched outside #header (vitest)
- GIVEN `topBarTitles` on and the classic menu style
- WHEN a person opens Files
- THEN Nextcloud's apps menu MUST show the app names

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
@e2e exclude covered by tests/Unit/Service/AppMenuPolicyTest.php::testNoPolicyLeavesEverythingFree (phpunit)
- GIVEN an install where nobody set a personal policy
- THEN every personal key MUST read as `free`
- AND a person's pins MUST still win over the administrator's

#### Scenario: Additive on a switch is refused
@e2e exclude a request the page never sends: the settings form offers no such value, so only a hand-made request reaches this refusal; proven by PHPUnit tests/Unit/Controller/AppMenuPolicyControllersTest.php
- GIVEN an administrator
- WHEN they send `{personalPolicy: {showCreateRow: "additive"}}`
- THEN the answer MUST be 400 naming `personalPolicy` and nothing MUST change

#### Scenario: An unknown key is refused
@e2e exclude a request the page never sends: the settings form offers no such value, so only a hand-made request reaches this refusal; proven by PHPUnit tests/Unit/Service/AppMenuPolicyTest.php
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
@e2e exclude covered by tests/Unit/Service/AppMenuPolicyTest.php::testAFixedOrderWinsAndFreeRestoresThePersons (phpunit)
- GIVEN an administrator set the order Files, Mail and made `order` fixed
- AND Anna had saved the order Mail, Files
- THEN Anna's menu MUST have the order Files, Mail
- WHEN the administrator makes `order` free again
- THEN Anna's menu MUST have the order Mail, Files

#### Scenario: A person cannot change a fixed switch
@e2e exclude a request the page never sends: the settings form offers no such value, so only a hand-made request reaches this refusal; proven by PHPUnit tests/Unit/Controller/AppMenuPolicyControllersTest.php
- GIVEN `showCreateRow` is fixed
- WHEN Anna sends `{showCreateRow: false}`
- THEN the answer MUST be 400 naming `showCreateRow` and nothing MUST change

#### Scenario: Drag to pin is refused when pins are fixed
@e2e tests/e2e/spec-coverage/apps-menu-pins-policy.spec.ts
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
@e2e exclude covered by tests/Unit/Service/AppMenuPolicyTest.php::testTheAdministratorsPinsStay (phpunit: with Intranet, Mail and Calendar pinned and additive, Anna sending Deck and Mail stores only Deck, her menu pins Intranet, Mail, Calendar, Deck and Bob's keeps the administrator's three)
- GIVEN an administrator pinned Intranet, Mail and Calendar and made `pinned` additive
- AND Anna sends the pins Deck, Mail
- THEN Anna's stored pins MUST be Deck
- AND her menu MUST pin Intranet, Mail, Calendar, Deck

#### Scenario: Five pins in total
@e2e exclude covered by tests/Unit/Service/AppMenuPolicyTest.php::testFivePinsInTotal (phpunit)
- GIVEN an administrator pinned four apps and made `pinned` additive
- WHEN Anna pins Deck and Talk
- THEN her menu MUST pin the four and Deck only

#### Scenario: An app the administrator hid stays hidden
@e2e exclude covered by tests/Unit/Service/AppMenuPolicyTest.php::testAnAppTheAdministratorHidStaysHidden (phpunit)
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
@e2e tests/e2e/spec-coverage/apps-menu-person-and-admin.spec.ts
- GIVEN `showCreateRow` is fixed
- WHEN Anna opens Menu settings
- THEN the Create row switch MUST be disabled with "Ingesteld door de beheerder"

#### Scenario: The administrator's pins are locked
@e2e exclude covered by tests/vitest/menuSettingsPolicy.spec.js::locks the administrator's pins and hidden apps of an additive list (vitest), which asserts the administrator's pin has a disabled pin switch with the note, and the saved pins keep it first
- GIVEN `pinned` is additive and the administrator pinned Mail
- WHEN Anna opens Menu settings
- THEN Mail MUST be listed first among the pins and MUST NOT offer unpin

### Requirement: The personal policy is audited and can be seeded (REQ-TQPP-005)
A change of `menu.personalPolicy` through the defaults endpoint MUST be logged in the theming audit trail as
`toggle_changed` with key `menu.personalPolicy` and the old and new JSON. The configuration bundle MUST export the
policy as `appMenu.personalPolicy` and import it with the same check (a value that does not pass is a bundle error and
nothing is imported). An install MAY seed it with `occ config:app:set thematiq menu.personalPolicy`.

#### Scenario: A changed policy is audited
@e2e exclude covered by tests/Unit/Controller/AppMenuPolicyControllersTest.php::testAChangedPolicyIsAudited (phpunit)
- GIVEN `pinned` is free
- WHEN an administrator makes it additive
- THEN the audit trail MUST hold `toggle_changed` for `menu.personalPolicy` with old `{}` and new `{"pinned":"additive"}`

#### Scenario: A bundle carries the policy
@e2e exclude covered by tests/Unit/Service/ConfigBundleServiceTest.php::testABundleCarriesTheAppMenuPolicy (phpunit)
- GIVEN a bundle with `appMenu.personalPolicy` `{"pinned":"additive","hidden":"additive"}`
- WHEN it is imported
- THEN `menu.personalPolicy` MUST hold that object

### Requirement: Named apps sit behind More
An administrator MAY name apps in `menu.folded`. The open menu MUST place every app it names
behind the fold toggle, after the other apps, and MUST draw the toggle ("More", unfolded
"Fewer") when such an app is shown, also when every other app fits above the fold. The
default MUST be an empty list, which leaves the menu as it was. A person MUST NOT be able to
set `menu.folded`.

#### Scenario: Folded apps behind More with room to spare
@e2e tests/e2e/spec-coverage/apps-menu-person-and-admin.spec.ts
- GIVEN 12 apps, 5 columns, 3 rows above the fold and `folded` deck and talk
- WHEN the apps menu opens
- THEN 10 apps MUST show, without deck and talk, and the More toggle MUST show
- AND after More, deck and talk MUST show after the toggle

#### Scenario: No folded apps
@e2e tests/e2e/spec-coverage/apps-menu-person-and-admin.spec.ts
- GIVEN 12 apps, 5 columns, 3 rows above the fold and no `folded`
- WHEN the apps menu opens
- THEN all 12 apps MUST show and no More toggle

#### Scenario: Only the administrator sets it
@e2e exclude no person-facing control; proven by tests/Unit/Service/AppMenuSettingsTest.php (testFoldedAppsAreTheAdministratorsList)
- GIVEN `menu.folded` deck and decidiq set by the administrator
- WHEN the settings for a person are read
- THEN `folded` MUST be deck and decidiq
- AND a person saving `folded` MUST be refused

### Requirement: The icon library offers line icons
The external apps' icon library MUST offer `shield-line` and `person-line`, and the menu MUST draw an external app
with one of them as a line, not filled.

#### Scenario: Keycloak with the line shield
@e2e exclude covered by tests/Unit/Service/AppMenuListStateTest.php::testALineShieldTileCarriesTheOutlineDrawnAsALine (phpunit) and tests/vitest/appMenuSettings.spec.js::marks the first section as work apps, and draws filled or line icons for external apps (vitest)
- GIVEN an external app with `icon: {library: "shield-line"}`
- WHEN the apps menu is drawn
- THEN its tile's glyph is the shield outline drawn as a line

#### Scenario: The filled icons stay filled

@e2e exclude covered by tests/Unit/Service/AppMenuExternalAppLineIconsTest.php::testFilledIconsStayFilled (phpunit)

- GIVEN an external app with `icon: {library: "shield"}`
- WHEN the apps menu is drawn
- THEN its glyph is filled, as before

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
