---
kind: code
---

## Why

The Proxy Services SignIn board (design-system `screens-src/proxyservices/SignIn.dc.html`) draws the sign-in
button in proxy.nl's red-orange #fa3200 with black #000000 on it (5.52:1). On the login page thematiq paints that
button from the shared primary tokens, so it showed Proxy black instead.

## What changes

- `css/tokens/proxyservices.css` sets the login button's own component tokens
  (`--nldesign-component-login-button-background-color` #fa3200, `-color` #000000,
  `-hover-background-color` #ffffff, the set's own hover). `css/component-scopes.css` reads those first on the
  login page only, so Nextcloud's primary buttons elsewhere stay Proxy black.
- The generated dark variant is regenerated from the changed light file.
