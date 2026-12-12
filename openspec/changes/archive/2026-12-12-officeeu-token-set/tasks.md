# Tasks: Office EU token set

## 1. Spec
- [x] 1.1 Proposal, design and the `officeeu-token-set` spec delta.

## 2. Token set
- [x] 2.1 `css/tokens/officeeu.css`, one flat `:root` block on the nldesign vocabulary.
- [x] 2.2 Logos: `officeeu.svg`, `officeeu-dark.svg`, `officeeu-on-light.svg`, `officeeu-emblem.svg`, `officeeu-emblem-grey.svg`.
- [x] 2.3 `token-sets.json` entry with `theming`, `layout`, `login` and a restricted `licence`; `officeeu.LICENSE.md`.
- [x] 2.4 Montserrat self-hosted (`scripts/build-fonts.js`, both font directories, REUSE.toml).
- [x] 2.5 Generated dark variant and `css/token-overrides/officeeu.css` (the navy bar in the dark, the derived pairs under AA, the login card logo).
- [x] 2.6 Generated token reference, contrast report, shell catalogue and coverage; licence and source tables.

## 3. Tests
- [x] 3.1 `tests/vitest/officeeuTokenSet.spec.js`: AA pairs light and dark, the palette, the tag line, the layout, the logos, the font.
- [x] 3.2 `tests/e2e/spec-coverage/officeeu-token-set.spec.ts`.
- [x] 3.3 `ShippedSetLicencesTest` lists `officeeu` as restricted; `LayoutOptionsServiceTest`, `SetLogoReachTest` and the layout vitests name it.
- [x] 3.4 Goldens re-recorded with the set in the seeded corpus.
- [x] 3.5 Files to the boards of design-system#1499: tokens in the set, the Files rules in `css/token-overrides/officeeu.css`.

