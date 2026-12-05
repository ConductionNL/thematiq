# Proposal: the login card may wear a stripe of its own

## Why
The Baarn boards draw two different stripes: under the top bar 200px of gold under the logo and
blue for the rest, 4px (DqHeader); over the login card gold, blue and gold in 6, 3 and 1, 5px
(NcLogin). css/brand-stripe.css draws one stripe for both places, so the login card wore the bar's.

## What changes
- `css/brand-stripe.css`: the shared stripe's image moves into `--thematiq-stripe-image`; the login
  card reads `--nldesign-login-brand-stripe-image` and `--nldesign-login-brand-stripe-height` first
  and falls back to the bar's stripe. Without the two tokens nothing changes for any set.
- `css/tokens/baarn.css` names both: gold, blue, gold in 6, 3, 1, 5px high.
