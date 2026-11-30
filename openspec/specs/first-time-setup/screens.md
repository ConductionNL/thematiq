# Screens

Source: ConductionNL/design-system#1213, branch `design/thematiq-apps-menu-walkthrough`. Boards are
canon: where this change and a board differ, the change follows the board.

- TqSetupWelcome (step 1, welcome) https://identity.conduction.nl/screens/board?id=thematiq/TqSetupWelcome: REQ-TQFS-001, 002, 004, 006
- TqSetupHouseStyle (step 2, choosing the house style) https://identity.conduction.nl/screens/board?id=thematiq/TqSetupHouseStyle: REQ-TQFS-004, 007
- TqSetupHouseStyleLicence (step 2, confirming a restricted house style) https://identity.conduction.nl/screens/board?id=thematiq/TqSetupHouseStyleLicence: REQ-TQFS-007
- TqSetupTheming (step 3, the Nextcloud theme) https://identity.conduction.nl/screens/board?id=thematiq/TqSetupTheming: REQ-TQFS-008
- TqSetupLoginPage (step 4, the login page) https://identity.conduction.nl/screens/board?id=thematiq/TqSetupLoginPage: REQ-TQFS-009
- TqSetupAppMenu (step 5, the apps menu and Apply) https://identity.conduction.nl/screens/board?id=thematiq/TqSetupAppMenu: REQ-TQFS-003, 010
- TqSetupDone (step 6, done) https://identity.conduction.nl/screens/board?id=thematiq/TqSetupDone: REQ-TQFS-003, 005, 011
- TqSetupAgain (the version card, set up again) https://identity.conduction.nl/screens/board?id=thematiq/TqSetupAgain: REQ-TQFS-003, 012

Board follow-ups (Ruben, 27 November 2026): TqSetupAppMenu loses its Style row (Workplace, Classic),
and TqTheming's Active token set card gets the switch "Keep the Nextcloud theme in line with the set"
(REQ-TQFS-013). Until they are drawn, this change leads on those two points.

The version card's completed state is drawn ("Completed by admin on 27-11-2026, 13:52"); the skipped,
earlier-version and not-set-up states are not, and follow the board when it draws them.
