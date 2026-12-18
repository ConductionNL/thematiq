# Tasks: which edge of the top bar the brand stripe runs along

## 1. Spec
- [x] 1.1 Proposal, design and the brand-stripe delta.

## 2. Service and controller
- [x] 2.1 `LayoutOptionValues`: `brand_stripe_edge`, its values, its default and its bundle name.
- [x] 2.2 `LayoutOptionsService::resolved()` and `LayoutStylesheets`: `brand-stripe-top` after the stripe's own sheets.
- [x] 2.3 `LayoutController::save()`: the value, validated and audited.

## 3. Admin page
- [x] 3.1 `templates/settings/admin.php`, `lib/Settings/Admin.php`: the control and the authorised key.
- [x] 3.2 `js/admin.js`, `js/admin-layout-panel.js`, `js/admin-token-set-panel.js`: saved with the others, the layer synced, the set's choice shown.
- [x] 3.3 Strings in every locale, Dutch translated.

## 4. Stylesheet
- [x] 4.1 `css/brand-stripe-top.css`.

## 5. Tests and docs
- [x] 5.1 PHPUnit: service, controller, bundle, manifest, the save golden.
- [x] 5.2 Vitest: the sheet's selector and declarations, the admin save body and layer sync, the page budget.
- [x] 5.3 `docs/features/toggles.md`.
