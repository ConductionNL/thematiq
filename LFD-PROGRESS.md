# LFD progress (cloud lane LFD, La Frankendesk layout)

Branch `cloud/lfd-frankendesk-theme` from `development`. Remove this file in the final commit.

## Plan

1. Assets and set entry: board logos (light, dark, with wordmark), emblem, grey emblem (watermark), `layout` block, `login` copy, surface tokens.
2. Login card: token-driven card width, seam, divider, outlined password button; copy keys `sso_hint`, `parts`, `password_label`, `remember_label`, `device_label`; thematiq l10n defaults so every card string follows the language (both sets).
3. Header `hairline`: new `header_style` value, loads `header-workplace` plus `header-hairline`.
4. Navigation: 264px, soft active row, 4px rows, grey counters, seam at the foot.
5. Dark block in `css/tokens/frankendesk.css`, regenerate dark variant (gate).
6. Widgets: flat white cards with hairlines, ground #f4f4f8.
7. Spec/docs, `composer check:strict`, lint, PR, merge.

## Done

- Set entry: layout block (light, hairline, 264, soft, no stripe), login copy (nl/en, sso hint, parts), ground #F4F4F8; board logos (light/dark with wordmark), emblem, grey emblem.
- `header_style` value `hairline` (LayoutOptionValues, LayoutStylesheets, admin template and scripts) + css/header-hairline.css.
- Login copy: `sso_hint`, `password_label`, `remember_label`, `device_label`, `parts_label`, `parts` (lib/Service/LoginParts.php); thematiq l10n defaults for Password / Remember me / Log in with a device; js/login-copy.js draws them.
- css/token-overrides/frankendesk.css: surfaces, login card, seam, outlined password button, navigation, widgets, dark scopes.
- Vitest: frankendeskWorkplace.spec.js (contrast), loginCopy additions, layoutBudget, updated layout walks; PHPUnit LayoutOptionsServiceTest updated (not yet run).

- Rendered on local NC 34.0.6 (sqlite, php -S, router at /tmp): login nl/en/de, light/dark, with a throwaway alternative-login app; Files and dashboard light/dark; Zuiddrecht login nl/en/de. Fixed: La Suite search wrapper field look, dark light-tint (bridge pins --color-primary-element-light).
- Specs merged into openspec/specs (workplace-layout, frankendesk-token-set), change archived at openspec/changes/archive/2026-11-30-frankendesk-workplace-theme; docs toggles.md and la-suite.md.
- Next: PHPUnit (composer install from source running; NC tree linked at /home/lib and /home/config), css-injection golden re-record, composer check:strict, PR.

## Findings

- nextcloud/server v34.0.6 cloned to /home/user/nextcloud/server (git proxy serves public GitHub reads); download.nextcloud.com is blocked. Earlier note: no Nextcloud server here and the proxy blocks download.nextcloud.com and GitHub archives of nextcloud/server: not rendered in Nextcloud.
- The board's dark field edge #6c6c82 is 2.66:1 on #2d2d39; used #7c7c93 (3.34:1).
- A token file may hold no at-rule (TokenCssShapeTest), so dark values live in css/token-overrides/frankendesk.css with `:root`-prefixed scopes, as zuiddrecht does.
- A shipped set's dark block (`@media (prefers-color-scheme: dark) { :root {…} }`) is read by the dark generator only.
