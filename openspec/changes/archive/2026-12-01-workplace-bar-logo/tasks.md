# Tasks: the logo in the workplace brand block

## 1. Spec
- [x] 1.1 Proposal, design and the workplace-header-brand delta.

## 2. Service and controller
- [x] 2.1 `LayoutOptionValues`: `workplace_bar_logo`, its values, its default and its bundle name.
- [x] 2.2 `LayoutOptionsService::resolved()` and `LayoutStylesheets`: the logo sheets after the workplace header's.
- [x] 2.3 `LayoutController::save()`: the value, validated and audited.

## 3. Admin page
- [x] 3.1 `templates/settings/admin.php`, `lib/Settings/Admin.php`: the control and the authorised key.
- [x] 3.2 `js/admin.js`, `js/admin-layout-panel.js`: saved with the others, the layer synced.
- [x] 3.3 Strings in every locale, Dutch translated.

## 4. Stylesheets and the kvk set
- [x] 4.1 `css/header-bar-logo-wordmark.css`, `css/header-bar-logo-none.css`.
- [x] 4.2 `token-sets.json`: the kvk layout block names `workplace_bar_logo: "wordmark"`.

## 5. Tests and docs
- [x] 5.1 PHPUnit: service, controller, bundle, the goldens.
- [x] 5.2 Vitest: the sheets, the admin save body and layer sync, the page budget.
- [x] 5.3 `docs/features/toggles.md`.
