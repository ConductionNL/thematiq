## Decisions

1. **A separate option, not a fourth placement.** `brand_stripe_placement` says WHICH surfaces carry
   the stripe (top bar, login card, both). The edge says WHERE on the top bar it runs. Folding the
   edge into the placement would need `header-top`, `header-and-login-top` and so on: two
   independent choices as one product list.
2. **Inside the bar, at its top edge.** The stripe already sits inside the bar for a reason
   (`css/brand-stripe.css`): Nextcloud places the content one header height from the top, so
   anything hanging outside the bar covers the first pixels of every app, and changing
   `--header-height` moves every app that positions against it. The top edge keeps that: the band
   overlays the top pixels of the bar, whose controls are vertically centred and take no hit.
3. **One small sheet after the shared rule.** Same pattern as the placement sheets: the colours,
   stops and height stay in the one shared rule; `brand-stripe-top.css` changes only `top` and
   `bottom` on the selector the shared rule uses for the bar.
