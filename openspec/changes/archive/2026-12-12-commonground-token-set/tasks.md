# Tasks: Common Ground token set

## 1. Spec
- [x] 1.1 Proposal, design and the `commonground-token-set` spec delta.

## 2. Token set
- [x] 2.1 `css/tokens/commonground.css`, one flat `:root` block on the nldesign vocabulary.
- [x] 2.2 Logos: `commonground.svg`, `commonground-dark.svg`, `commonground-on-light.svg`, `commonground-emblem.svg`, `commonground-emblem-grey.svg`.
- [x] 2.3 `token-sets.json` entry with `theming`, `layout`, `login`, `font` and a restricted `licence`; `commonground.LICENSE.md`.
- [x] 2.4 Nunito Sans self-hosted (`scripts/build-fonts.js`, both font directories, REUSE.toml).
- [x] 2.5 Generated dark variant and `css/token-overrides/commonground.css` (the navy bar in the dark, two derived pairs, the login card logo).
- [x] 2.6 Generated token reference, contrast report, shell catalogue and coverage; licence and source tables.

## 3. Tests
- [x] 3.1 `tests/vitest/commongroundTokenSet.spec.js`: AA pairs light and dark, the palette, the seam, the layout, the logos, the font.
- [x] 3.2 `tests/e2e/spec-coverage/commonground-token-set.spec.ts`.
- [x] 3.3 `ShippedSetLicencesTest` lists `commonground` as restricted; `LayoutOptionsServiceTest` and the layout vitests name it as a set with layout.
- [x] 3.4 Goldens re-recorded with the set in the seeded corpus.
