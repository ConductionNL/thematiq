# SSO label only for a real single sign-on

## Why
On the Zuiddrecht tenant the only alternative login is the registration app's "Aanmelden" button. The login card labelled it "Inloggen met uw gemeenteaccount", so a visitor who wanted to sign in landed on the registration form.

## What changes
`js/login-copy.js` counts as single sign-on every alternative login except the registration app's button (class `register-button` or a link into `/apps/registration`). Only those get the SSO label, the icon, the move above the form and the divider. A page whose only alternative login is registration is left as Nextcloud draws it.

## Decision
The story offered "href points at user_oidc" or a configurable list. A fixed exclusion of the registration app is chosen instead: it needs no configuration, and other single sign-on apps (user_saml, user_oidc) keep working without being named.

## Impact
Frontend script and its vitest spec. No PHP, no schema.
