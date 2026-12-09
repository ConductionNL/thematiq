## Context

`css/public-bridge.css` is the one mapping from the `--nldesign-*` layer every set declares onto
the `--utrecht-*` roles a portal paints from. It carried `--utrecht-alert-ok-color`,
`-warning-color` and `-error-color`, and the plain notice's ground, but no ground or line for a
typed melding. Portaliq's `NlBanner` reads exactly those, with the document ground as its fallback.

## Decisions

- **One mapping, not fifty.** The grounds are mapped in the bridge, not written into each set,
  as the bridge's own header says. A set may still name its own values in the website vocabulary.
- **Three fallbacks, in order of specificity.** `--nldesign-website-alert-<kind>-background-color`
  (the board's exact value), then `--nldesign-component-status-badge-<status>-background-color`
  (the wash a hand-drawn set already names for its badges, which the dark generator also carries),
  then `color-mix(in srgb, <status colour> 12%, <page ground>)`. The line mixes 40%. Mixing on the
  page ground, not on white, keeps a dark set's melding dark.
- **The ink is a website token, not a change to `--nldesign-color-text`.** The workplace's text
  colour is read by every instance page; the boards' #1A1A1A is the site's. The roles read
  `--thematiq-website-text`, which falls back to the shared colour, so no other set moves.
- **Zuiddrecht names the board, not the badge.** The badge wash #FCEDEC is one step from the
  board's #FDECEC; the set names #FDECEC so a measurement against the board matches exactly.
  Ink on it 15.24:1, #A30000 on it 7.19:1, computed.

## Verification

`tests/vitest/publicBridgeRoleLayer.spec.js` resolves the bridge and the set the way a page does:
zuiddrecht's error ground and line, its ink on seven roles, zuidwaard's badge wash, amsterdam's
mix and the bare bridge's fallback. The token-set gate (`bash scripts/token-set-gate.sh`) ran
green: 459 PHPUnit tests, 16 vitest files, dark variant and reference regenerated. A Chromium
render of the banner rules against the bridge and each set, before and after, confirms the
computed colours.
