# Tasks: the Rijkshuisstijl set hangs the lint on the login page only

## 1. Spec
- [x] 1.1 Proposal, design, the rijkshuisstijl-token-set delta.

## 2. The layer and the logo
- [x] 2.1 `css/token-overrides/rijkshuisstijl.css`: the login scope with the three lint tokens and the filter; the light layout's guest logo as the lint; the dark login twins; the header comment.
- [x] 2.2 `img/logos/rijkshuisstijl.svg`: the `nederland-map` icon in lintblauw 500 (EUPL-1.2), same path.
- [x] 2.3 `docs/reference/token-set-notes/rijkshuisstijl.md`, the generated page, `brand-identity.md`, `assets.md`.

## 3. Tests
- [x] 3.1 `tests/vitest/rijkshuisstijlTokenSet.spec.js`: rule by rule, 10 checks.
- [x] 3.2 Live check on a Nextcloud with the set active (coordinator): the login page with the 48 by 96 lint and the white map at its foot, light and dark; the header without a ribbon, the map at the left. Done 3 Dec 2026 by live-thematiq-1 on a sandbox Nextcloud 34 (sqlite, php -S, set confirmed and active, core theming not synced), Playwright at 1440x900 in light and prefers-color-scheme dark: the login page hangs the 48 x 96 px lint in lintblauw 500 with the white map at its foot (light) and the dark twin #6492c9 with the map in the dark wit (dark); the header after sign-in has no ribbon and the map at the left.
