---
kind: code
---

## Why

The La Frankendesk SignIn board draws a shield before "Inloggen met je account" and an SSO button without inner
padding, and an 18px Remember me box. compdiff on ConductionNL/frankendesk (Image run 46647138116, board
frankendesk-SignIn) flags: icon absent on live, paddingLeft/Right 4 vs 0, toggle 24px vs 18px.

## What changes

- **`lib/Service/LoginCopyService.php`**: a new login key `sso_icon`, one SVG path (24px box), checked with
  `LoginParts::isPath`; anything else is dropped.
- **`js/login-copy.js`**: with exactly one alternative login and an `ssoIcon`, an 18px icon goes before the
  button's words, once, `aria-hidden`.
- **`token-sets.json`**: the `frankendesk` login block names the shield.
- **`css/token-overrides/frankendesk.css`**: the icon 10px before the words, the button without inner padding, the
  Remember me box 18px.

Generic: any set (or an administrator's login copy) can give its SSO button an icon. Without the key nothing changes.
