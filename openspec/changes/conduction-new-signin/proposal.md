# conduction-new: the workplace sign-in

## Why
The design-system board conduction/SignIn (PR #1509, merged 14 Dec 2026) draws the staff login with a cobalt brand panel and a white form. Today's page is plain cobalt-on-pale.

## What changes
- css/token-overrides/conduction-new.css: 7/12 cobalt panel with the hex mesh (img/login-mesh.svg, cobalt-600 outlines, no gradient), the white wordmark in its corner, a 5/12 white form without a card, 48px fields and buttons, secondary style for device and SSO login, an "of" divider, the red-50 error banner with a 3px red-700 rail, light whatever the user theme, one column under 720px.
- tests/vitest/conductionNewSignIn.spec.js.
- Not in this change: the brand copy (eyebrow, welcome line, lede), the app ring, the trust lines and the forgot-password link beside the label. Nextcloud's login has no slot for them; they need a generic opt-in `layout.guest.php` template override, which is a separate change.

## AA pairs (measured)
white on cobalt `#21468b` (button): 9.08:1; cobalt-400 `#4d69a4` footer on white: 5.42:1; red-700 `#8d1720` on red-50 `#fce8ea`: 7.85:1; field edge cobalt-300 `#8095bd` on white: 3.02:1 (UI, 3:1).
