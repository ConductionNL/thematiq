# Tasks

- [x] `--thematiq-bell-unread` / `--thematiq-bell-unread-text` in `css/error-contrast.css`, defaulting to the set's error red and the error button label; Nextcloud's own `.notification__dot` filled with it
- [x] Workplace header dot (`css/header-workplace.css`) and the kvk, zuidwaard and frankendesk count badges read the token instead of the accent / badge colour
- [x] `tests/vitest/headerBell.spec.js` (every bell reads the token, the default and the Nextcloud dot) and `tests/vitest/kvkHeader.spec.js`; full vitest, eslint green
- [x] Live on Nextcloud 34.0.6 with two unread notifications, before -> after: kvk count #ff9300 -> #d70d0d (white figures), rijkshuisstijl dot #0f172a -> #d52b1e, zuiddrecht #cc0000 (unchanged), zuidwaard count #f28c28 -> #b30000 (white), vaartveld dot #1b1c1d -> #b30000, frankendesk #e1000f (unchanged, now through the token); 0 page errors
