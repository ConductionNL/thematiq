# Tasks: core-theming-catch-up

- [x] 1.1 `CoreThemingFollow::apply()` records `core_theming_synced_set`; `catchUp()` applies the active set when it follows and differs
- [x] 1.2 `ActiveTokenSetService::catchUpNextcloud()` and `CoreThemingCatchUpJob` (300 s), registered in `info.xml`
- [x] 1.3 Unit tests: CoreThemingCatchUpTest
- [x] 1.4 Proof on a fresh Nextcloud with OpenRegister's zuiddrecht example set (openregister change example-sets-from-config, task 4.1). Proven on Nextcloud 35.0.4 on 27 Dec 2026 with `token_set` = `zuiddrecht` and `core_theming_follows_set` = 1 written as app config (the example-set install itself was not run): one CoreThemingCatchUpJob run set primary colour #3669A5, the background colour and the logo, and a second run left the theming cache buster unchanged.
