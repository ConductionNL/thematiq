## Decisions

- **The bar's band in the set's own sheet, not the generic brand stripe.** `brand_stripe` with edge `top` and
  placement `header` draws the same band, but its three stylesheets would put La Frankendesk's Mail page 1.2 KB
  gzipped over the layout budget (`tests/vitest/layoutBudget.spec.js`). The stripe tokens are set anyway, so an
  administrator who switches the option on gets the tricolore.
- **The bell count stays `#e1000f` in the dark.** The record lightens rouge to `#f95c5e` in the dark, but white on it
  measures under 3:1; the count keeps the light rouge (white 5.0:1), the band and red text use the dark tone.
- **The dark field underline is `#cecece`** (the dark text grey), so the field keeps a visible boundary on `#242424`.
