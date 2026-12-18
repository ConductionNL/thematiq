## Source

The set is Conduction's own design for the demo, drawn first on identity.conduction.nl/screens
(set `zuidwaard`): the sun under a roof, navy #243B6B for actions, sun orange #F28C28 as the
accent, Source Sans 3. The token file header lists the contrast of every pair it names.

## Decisions

- **The sun is never interactive.** #F28C28 on white is 2.4:1, so it paints no button, link,
  focus or primary token. It is the sun in the sun line, the count badge with ink on it (6.95:1)
  and the "today" marker; as text it is #9A4D00 (6.11:1 on white).
- **The sun line along the top.** `brand_stripe_edge: top`, 6px, a quarter sun and three quarters
  navy, on the bar and the login card. The flat-band tokens say sun, navy, navy in 1 : 2 : 1 for
  the component library.
- **Nextcloud's radius scale**, as zuiddrecht: 8px controls, 12px containers. The boards' 6px and
  8px are the portal's (`--nldesign-website-border-radius*`).
- **The dark badge stays the sun.** The generator dims the badge to a dark orange with white on
  it; the overrides pin #f28c28 with ink in both dark scopes, the way vaartveld pins its own.
- **Dutch first.** Every login, 404 and app-menu string carries `nl` then `en`, in the "je"
  register, with no em-dash.

## Verification

`tests/vitest/zuidwaardTokenSet.spec.js` resolves the cascade (light file; generated dark file
with the overrides on top, per dark scope) and computes each ratio, so the header's AA claim is
measured on every run. The token-set gate (`bash scripts/token-set-gate.sh`) covers the
vocabulary audit, the dark variant freshness, the layout defaults and the reference docs.
