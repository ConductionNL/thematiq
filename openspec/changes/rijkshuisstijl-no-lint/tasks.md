# Tasks: the Rijkshuisstijl set hangs no lint

## 1. Spec
- [x] 1.1 Proposal, design, the rijkshuisstijl-token-set and css-architecture deltas.

## 2. The layer
- [x] 2.1 `css/token-overrides/rijkshuisstijl.css`: the three lint tokens removed from the light block and from both dark scopes; the header comment says why.
- [x] 2.2 `docs/reference/token-set-notes/rijkshuisstijl.md` and the generated page `docs/reference/token-sets/rijkshuisstijl.md`: the logo row says no lint.

## 3. Tests
- [x] 3.1 `tests/vitest/rijkshuisstijlTokenSet.spec.js`: the three tokens absent in both blocks.
- [x] 3.2 Live check on a Nextcloud with the set active: the logo at the left on white, no ribbon, light and dark (coordinator). Done 3 Dec 2026 by live-thematiq-1 on a sandbox Nextcloud 34 (sqlite, php -S, set confirmed and active, core theming not synced), Playwright at 1440x900 in light and prefers-color-scheme dark: the map logo at the left of the header (x 14 px, 62 x 47) on white, no ribbon (--nldesign-size-lint 0px, logo background transparent), light and dark. Note: in the dark the map keeps lintblauw 500 on the black header (about 2:1); logos are exempt from WCAG contrast, follow-up only if the board draws a light map.
