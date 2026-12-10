# Tasks: the page reloads when a new set changes the top bar

## 1. Spec
- [x] 1.1 Proposal, design and the deltas for `token-set-apply-dialog`, `theme-preview`, `custom-token-sets`, `theming-sync-dialog` and `css-architecture`.

## 2. Server
- [x] 2.1 `HeaderUserService::HEADER_SCRIPTS` and `AppMenuService::SCRIPTS`, looped over by both `emitScript()` methods.
- [x] 2.2 `topBarScripts` in `CssInjectionService::getStylesheetManifest()`, decided from the page's layout stylesheets.

## 3. Admin panel
- [x] 3.1 `LayerSwap.topBarNeedsReload()` compares the manifest's groups with the scripts on the page.
- [x] 3.2 `applyLayersFor()` returns the reload sentinel before swapping; Apply, Preview, Discard preview, create and apply, and deleting the active set reload on it.
- [x] 3.3 The apply dialog's lead says the page reloads; the theming offer comes before the reload; the result is shown after it.
- [x] 3.4 Unsaved work, including every Save card's draft, is asked about before anything is saved; Cancel leaves the page and the server as they were.
- [x] 3.5 Save as new theme clears its rows and reloads after the leftover overrides are saved, with their message.

## 4. Tests
- [x] 4.1 `tests/vitest/layerSwapTopBar.spec.js`, `tests/vitest/admin-apply-top-bar-reload.spec.js` and the top-bar tests in `tests/vitest/admin-token-editor.spec.js`.
- [x] 4.2 `CssInjectionServiceTest::testTheManifestNamesTheTopBarScriptsTheSetLoads`; the CSS injection golden recording re-recorded.
- [x] 4.3 Live check (done-thematiq cloud, 10 Dec 2026, NC 34.0.7 + PostgreSQL 16, thematiq main 29766e6c): the manifest names both top-bar groups as loading for conduction-new and zuiddrecht and neither for nextcloud; applying Nextcloud (Base) from Conduction 2026 shows the lead 'the page reloads to show it', reloads into a new document and leaves no header-* or workplace-apps script on the page (2 before, 0 after).
