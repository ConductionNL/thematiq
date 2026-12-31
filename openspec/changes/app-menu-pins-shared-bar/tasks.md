# Tasks: app-menu-pins-shared-bar

Each group is one story (one PR from fresh `main`). Order: 1, 2, 3, then 4 (waits for 1, 2 and the OpenProject endpoint), then 5.

## 1. Pin an app that links to another program
- [ ] `js/app-menu.js`: one `navigationEntries()` reader of `core` / `apps`; `navigationIds()` and `resolvePin()` use it
- [ ] `keyOf()`: app id from `/apps/<id>`, else the id of the navigation entry whose `href` equals the tile's, else the old fallback
- [ ] Vitest: pin `integration_openproject` linking to `https://openproject.example.org`, save sends `integration_openproject`, a reload draws the pin; the saved order keeps its key when another app is added

## 2. Six pins, and the full bar on screen
- [ ] `AppMenuPins::MAX`, `AppMenuSettings::MAX_PINNED`, `PINS_MAX` (`js/app-menu.js`), `MAX_PINNED` (`js/dialogs/menu-settings-dialog.js`) to 6
- [ ] Pin bar `full()` and `fullText()`; while dragging over a full bar: no slot, chip with `fullText()`; Alt+P uses `full()`
- [ ] l10n: "You can pin up to {max} apps." exists; check nl "Je kunt maximaal {max} apps vastzetten."
- [ ] Walkthrough copy of step `pin` in `openspec/specs/apps-menu-walkthrough/spec.md` and its l10n strings: "at most five" becomes "at most six" (en and nl)
- [ ] PHPUnit: AppMenuPinsTest (six kept), AppMenuPolicyTest::testSixPinsInTotal, AppMenuSettingsTest, AppMenuValueRulesTest; Vitest: the chip on a full bar, menuSettingsDialog six

## 3. Drag a pin along the bar
- [ ] Pin drags use `bar.over()`; `place(el, x)` while dragging over the bar; `reorder(key)` on release over the bar; unpin off the bar; cancel re-renders
- [ ] Pins that are not drawn keep their index
- [ ] Remove `inBar()` when nothing uses it
- [ ] Vitest: move and announce and save; release after the last pin keeps it; a hidden pin keeps its place; cancel changes nothing

## 4. Keep the pins and the bar in OpenProject the same
- [ ] Verify `OCA\OpenProject\Service\OpenProjectAPIService::request()` of the supported integration_openproject versions sends `['body' => json]` as the POST body; record the result in design.md
- [ ] `lib/Service/AppMenuSharedPins.php`: `available()`, `sync()`, the agreed user value, the 900 s pause, resolution by class name through the container (no `use` of the integration)
- [ ] `AppMenuPinsController::save()` runs `sync(changed: true)`; new `sync()` action and route `POST /app-menu/pins/sync`
- [ ] `AppMenuListState`: `pinsShared: true` when available
- [ ] `js/app-menu.js`: change counter, `adopt()`, `fetchShared()` after draw, on `visibilitychange` and `pageshow` (persisted)
- [ ] Fleet apps: `AppMenuKeys::FLEET`, the offered list from the person's navigation entries, POST `offered` in `sync()` step 8 with its hash in the agreed value; PHPUnit for the three scenarios of "OpenProject's app menu shows the fleet apps offered here"
- [ ] Spec `@spec` tags on every new method
- [ ] PHPUnit `tests/Unit/Service/AppMenuSharedPinsTest.php`: every scenario of the requirement, with the integration service mocked; controller test for 401 and the sync action
- [ ] Vitest: an open page adopts, a change in flight is not overwritten
- [ ] Manual check on a local Nextcloud with integration_openproject and an OpenProject with openproject-thematiq (the workspace demo), noted in the PR

## 5. The name in OpenProject
- [ ] `AppMenuSharedPins::name()` before the policy check: only to a bar with a `name` key, only when it differs, first 255 characters
- [ ] PHPUnit: once, not to an older plugin, not when empty, also with fixed pins
