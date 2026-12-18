# Design: dark logo choice

## Decisions
- One app value `dark_logo_mode` (`set` default, `same`, `custom`) plus `dark_logo_asset` (JSON metadata of the
  own file: mime, size, uploadedAt, name). The file lives in app data folder `dark-logo`.
- `LogoLayerService::darkLayer()` decides: `same` restates the light logo in both dark scopes (the generated dark
  file names the set's dark logo, so saying nothing would keep it); `custom` with a stored file points both dark
  scopes at the public asset route with `?v=<uploadedAt>`; anything else keeps today's behaviour. An admin's brand
  logo still wins in both modes, as before.
- The asset route is a public page (`#[PublicPage]`, no CSRF): the login page shows the dark logo to visitors.
  The bytes are served with `nosniff` and a CSP that allows no script, as the document assets are.
- SVG uploads pass the same active-content check as the document assets; only SVG and PNG are accepted, as the
  board says.
