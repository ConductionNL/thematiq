# Tasks: Common Ground token set

## 1. Spec
- [ ] 1.1 Proposal, design and the `commonground-token-set` spec delta.

## 2. Token set
- [ ] 2.1 `css/tokens/commonground.css`, one flat `:root` block on the nldesign vocabulary.
- [ ] 2.2 Logos: `commonground.svg`, `commonground-dark.svg`, `commonground-on-light.svg`, `commonground-emblem.svg`, `commonground-emblem-grey.svg`.
- [ ] 2.3 `token-sets.json` entry with `theming`, `layout`, `login`, `font` and a restricted `licence`; `commonground.LICENSE.md`.
- [ ] 2.4 Nunito Sans self-hosted (`scripts/build-fonts.js`, both font directories, REUSE.toml).
- [ ] 2.5 Generated dark variant and `css/token-overrides/commonground.css` (the navy bar in the dark, two derived pairs, the login card logo).
- [ ] 2.6 Generated token reference, contrast report, shell catalogue and coverage; licence and source tables.

## 3. Tests
- [ ] 3.1 `tests/vitest/commongroundTokenSet.spec.js`: AA pairs light and dark, the palette, the seam, the layout, the logos, the font.
- [ ] 3.2 `tests/e2e/spec-coverage/commonground-token-set.spec.ts`.
- [ ] 3.3 `ShippedSetLicencesTest` lists `commonground` as restricted; `LayoutOptionsServiceTest` and the layout vitests name it as a set with layout.
- [ ] 3.4 Goldens re-recorded with the set in the seeded corpus.
