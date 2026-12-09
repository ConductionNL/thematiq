# Design: the Rijkshuisstijl set hangs the lint on the login page only

- **Scope by selector, not by a new token.** `theme.css` reads the three lint tokens wherever they
  resolve. Declaring them on `:root body#body-login` and `:root body.guest` in the set's own layer
  gives the login and guest pages the ribbon and leaves `:root`, and so the header, at the nldesign
  defaults. No shared sheet changes; no other set sees anything (the layer loads with the set).
- **Two login layouts, one answer.** With the NL Design sheet alone the login box carries a strip
  (`::before`) and a stamp (`::after`) drawn from the tokens; the stamp shows the set's logo through
  `--nldesign-logo-filter`, so the scope sets `brightness(0) invert(1)` and the lintblauw map turns
  wit. With the light workplace layout (`workplace-login.css`) that stamp is hidden and Nextcloud's
  guest logo (`#header.header-guest .logo`) stands above the card; the layer makes that box the lint
  (width and height from the lint tokens, the ribbon colour as its ground, no background image) and
  draws the mark with a pseudo-element that masks `--nldesign-logo-url` in
  `--nldesign-color-primary-text`: wit in the light, `#000000` in the dark, as the SignIn and
  SignInDark boards draw it. The selectors carry one pseudo-class more than the layout's own rules
  (`:root … :not([hidden])`), so they win whatever the load order.
- **The dark twin.** Both dark scopes of the layer get a login scope beside them with
  `--nldesign-color-logo-background: #6492c9` (dark lintblauw 500) and `--nldesign-logo-filter:
  brightness(0)`. The vitest spec checks both carry the same values, as it does for the main dark
  scopes.
- **The map replaces the crown in the file.** Masking the crown beeldmerk (a filled 50 by 100 rect
  with the crown knocked out) gives a white block; masking the map gives the map. The file keeps its
  path, so nothing that names `img/logos/rijkshuisstijl.svg` (the manifest, the converter's
  `--nldesign-logo-url`, the golden fixtures) changes. The file says its source and licence in its
  comment.
- **Verification.** Vitest `tests/vitest/rijkshuisstijlTokenSet.spec.js` (10 checks), the full vitest
  suite, stylelint on the layer, eslint on the spec, `composer docs:token-reference`,
  `npm run audit:token-sets:check`, the PHP token and CSS tests. Live check on a Nextcloud with the
  set active (coordinator): login page with the 48 by 96 lint and the white map at its foot, light
  and dark; header without a ribbon, the map at the left.
