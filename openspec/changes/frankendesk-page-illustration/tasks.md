# Tasks: the illustration on the La Frankendesk page ground

## 1. Spec
- [x] 1.1 Proposal, design and the frankendesk-token-set delta.

## 2. The picture
- [x] 2.1 `img/illustrations/`: PNG, colour SVG, light and dark tone SVGs, `SOURCE.md`; `REUSE.toml` entry.

## 3. The set
- [x] 3.1 `token-sets.json`: `page_watermark` on, credit in the description.
- [x] 3.2 `css/token-overrides/frankendesk.css`: the watermark tokens in the three scheme scopes.
- [x] 3.3 `tests/vitest/frankendeskWorkplace.spec.js`, `tests/vitest/layoutOptions.spec.js`: the layout block.
- [x] 3.4 Docs: `docs/features/la-suite.md`, `docs/reference/token-set-licences.md`.

## 4. Verification
- [x] 4.1 vitest, stylelint, eslint on the touched files.
- [x] 4.2 PHPUnit: the css-injection golden re-recorded for the new option of the set.
- [ ] 4.3 compdiff LpToday and DqCases on the La Frankendesk demo (THEMATIQ_REF to the merged commit).
