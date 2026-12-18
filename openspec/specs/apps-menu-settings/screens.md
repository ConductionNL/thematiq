# Screens: apps-menu-settings

- AppMenuSettings https://identity.conduction.nl/screens/board?id=werkplek/AppMenuSettings&ds=zuiddrecht
- AppMenuConfiguration https://identity.conduction.nl/screens/board?id=werkplek/AppMenuConfiguration&ds=zuiddrecht
- AppMenuTheming https://identity.conduction.nl/screens/board?id=werkplek/AppMenuTheming&ds=zuiddrecht
- AppMenuExternalApp https://identity.conduction.nl/screens/board?id=werkplek/AppMenuExternalApp&ds=zuiddrecht

## header-buttons-follow-shape (REQ-TQMS-001)

The boards that show the top bar and the apps menu. They draw the round shape; the square shape is the
menu's square icon applied to every icon of the bar and the menu (`design.md`). Boards are canon.

### The top bar

- DqHeader (the bar with the bell, the contacts menu, the Create button and the person) https://identity.conduction.nl/screens/board?id=werkplek/DqHeader&ds=zuiddrecht: REQ-TQMS-001
- AppMenuPin (the bar with the pins) https://identity.conduction.nl/screens/board?id=werkplek/AppMenuPin&ds=zuiddrecht: REQ-TQMS-001

### The apps menu

- AppMenu https://identity.conduction.nl/screens/board?id=werkplek/AppMenu&ds=zuiddrecht: REQ-TQMS-001
- AppMenuAll https://identity.conduction.nl/screens/board?id=werkplek/AppMenuAll&ds=zuiddrecht: REQ-TQMS-001
- AppMenuQuickActions (the Create row) https://identity.conduction.nl/screens/board?id=werkplek/AppMenuQuickActions&ds=zuiddrecht: REQ-TQMS-001

### The setting

- AppMenuSettings (Menu settings, the round and square samples) https://identity.conduction.nl/screens/board?id=werkplek/AppMenuSettings&ds=zuiddrecht: REQ-TQMS-001

## top-bar-contacts-switch (REQ-TQCM-001, REQ-TQCM-002)

### Boards

- werkplek/AppMenuConfiguration (Menu settings, Configuration, with the contacts menu switch after the create switches) https://identity.conduction.nl/screens/board?id=werkplek/AppMenuConfiguration&ds=zuiddrecht: REQ-TQCM-001, REQ-TQCM-002
- thematiq/TqLayout (the switch in the Menu card of Layout and options) https://identity.conduction.nl/screens/board?id=thematiq/TqLayout: REQ-TQCM-002

### Existing boards it keeps

- werkplek/AppMenu https://identity.conduction.nl/screens/board?id=werkplek/AppMenu&ds=zuiddrecht: the top bar with the contacts menu, the switch on
- werkplek/DqHeader https://identity.conduction.nl/screens/board?id=werkplek/DqHeader&ds=zuiddrecht: the end of the top bar, where the button leaves a gap that closes

## apps-menu-show-titles (REQ-TQMT-001 to REQ-TQMT-006)

### Boards

- werkplek/AppMenuTheming (Menu settings, Theming: "Show titles", directly under it "Show titles in the top bar" (off), then "Show payoff", disabled while titles is off) https://identity.conduction.nl/screens/board?id=werkplek/AppMenuTheming&ds=zuiddrecht: REQ-TQMT-001, REQ-TQMT-004, REQ-TQMT-005
- werkplek/AppMenuWithoutTitles (the open apps menu with titles off: icons only in every section, a tooltip on the focused entry) https://identity.conduction.nl/screens/board?id=werkplek/AppMenuWithoutTitles&ds=zuiddrecht: REQ-TQMT-002, REQ-TQMT-003

- werkplek/AppMenuBarTitles (the top bar with titles in the top bar on: the pins show their name next to the icon) https://identity.conduction.nl/screens/board?id=werkplek/AppMenuBarTitles&ds=zuiddrecht: REQ-TQMT-006
- werkplek/AppMenuPin (the pinned apps icon-only, with the name tooltip) https://identity.conduction.nl/screens/board?id=werkplek/AppMenuPin&ds=zuiddrecht: REQ-TQMT-003, REQ-TQMT-006
- thematiq/TqLayout (the Menu card of Layout and options, with "Show titles in the top bar" in place of the older option) https://identity.conduction.nl/screens/board?id=thematiq/TqLayout: REQ-TQMT-005, admin-settings

### Board follow-ups

- thematiq/TqSetupAppMenu: "Show titles" before "Show payoff".

### Existing boards it keeps

- werkplek/AppMenuAll https://identity.conduction.nl/screens/board?id=werkplek/AppMenuAll&ds=zuiddrecht: the menu with titles on, unchanged
- werkplek/AppMenuQuickActions https://identity.conduction.nl/screens/board?id=werkplek/AppMenuQuickActions&ds=zuiddrecht: the Create row with titles on, unchanged
- thematiq/TqSetupAppMenu https://identity.conduction.nl/screens/board?id=thematiq/TqSetupAppMenu: the setup wizard's apps menu step
