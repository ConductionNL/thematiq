# Tasks: core-theming-name

- [x] 1.1 `ScheduledCoreThemingSync` offers `name`, writes it through `ThemingService::applyName()` and records `synced_name`
- [x] 1.2 A set without a name, and the switch to Nextcloud's own set, undo only a name thematiq wrote (`ThemingService::undoName()`)
- [x] 1.3 `BrandingCaptureService::capture()` keeps core theming's name
- [x] 1.4 `zuiddrecht` carries `theming.name` = `Gemeente Zuiddrecht`; `composer compile:manifest`
- [x] 1.5 Unit tests: ScheduledCoreThemingSyncTest, ThemingServiceTest, BrandingCaptureServiceTest
- [ ] 1.6 Proof on a fresh Nextcloud: the Zuiddrecht example set followed by one CoreThemingCatchUpJob run shows "Gemeente Zuiddrecht" in the header
