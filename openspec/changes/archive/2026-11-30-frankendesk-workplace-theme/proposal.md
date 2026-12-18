# La Frankendesk wears its boards

## Why

The `frankendesk` set was the `lasuite` colours plus the La Frankendesk logo, with no `layout` block. Nextcloud under it did not look like the La Frankendesk boards on Conduction's screens site (design system, `screens-src/frankendesk`: Header, Sidebar, SignIn, SignInDark, LpToday, DqCases). On the Zuiddrecht demo, "Password", "Remember me" and "Log in with a device" stayed English on an otherwise Dutch login card.

## What changes

- The set gets a `layout` block: the light workplace, a new header style `hairline`, a 264px navigation, the soft entry, no stripe. Its ground becomes #F4F4F8.
- `header_style` accepts `hairline`: the workplace bar plus `css/header-hairline.css` (64px white bar with a hairline, logo with wordmark, search as a button, quiet waffle, light active app).
- The login copy accepts `sso_hint`, `password_label`, `remember_label`, `device_label`, `parts_label` and `parts`. The script draws the helper line under the SSO button and the parts of the workplace under the card.
- The card's own Nextcloud words follow this app's translation for every set, so the whole card is in one language.
- `css/token-overrides/frankendesk.css` draws the login card, the seam, the outlined password button, the workplace surfaces, the navigation and the dark mode of the SignInDark board.
- The board logos (light and dark, with the wordmark), the emblem and the grey emblem for the watermark replace the mark-only logo.

## Impact

- `token-sets.json`, `css/header-hairline.css`, `css/workplace-login.css`, `css/token-overrides/frankendesk.css`, `js/login-copy.js`, `js/admin.js`, `js/admin-layout-panel.js`, `templates/settings/admin.php`, `lib/Service/LayoutOptionValues.php`, `lib/Service/LayoutStylesheets.php`, `lib/Service/LoginCopyService.php`, `lib/Service/LoginParts.php`, `img/logos/frankendesk*.svg`, l10n.
- Zuiddrecht keeps its look; its login card now says every word in the browser's language.
