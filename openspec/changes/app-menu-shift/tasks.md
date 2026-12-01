# Tasks
- [x] Generic `--thematiq-app-menu-shift-x` on the menu wrapper, default 0
- [x] kvk: shift -41px, brand block ends at its caption
- [x] Vitest assertions
- [x] Measured locally: apps button 274.5 (board 274.5), panel left 151 (board 151), compdiff kvk-AppMenu panel 0 flags
- [x] Check on a board-look app (Dossiq's CnBrandBar) once a local stack has Dossiq. Measured 1 Dec 2026 (live-thematiq-1, NC 34.0.6 on MariaDB, thematiq 625ea25e, OpenRegister main, Dossiq development 71c50996 with nextcloud-vue 2.284.1, kvk set, 1440px): under thematiq's light layout CnBrandBar steps back and the top bar carries thematiq's brand, so Dossiq's board-look page has the same chrome as the dashboard. Dossiq: apps button 206, panel 83 (button - 123), arrow 175; Dashboard: button 239, panel 116 (button - 123), arrow 208. The shift (-41px) holds on both; the button sits left of the board's 274.5 only because the sandbox brand reads 'Nextcloud' (no kvk-demo organisation name or synced logo).
