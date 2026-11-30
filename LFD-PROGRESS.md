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

- (nothing yet)

## Findings

- No Nextcloud server here and the proxy blocks download.nextcloud.com and GitHub archives of nextcloud/server: not rendered in Nextcloud.
- A shipped set's dark block (`@media (prefers-color-scheme: dark) { :root {…} }`) is read by the dark generator only.
