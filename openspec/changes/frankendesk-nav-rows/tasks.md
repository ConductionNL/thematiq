# Tasks: La Frankendesk navigation rows

## 1. Spec
- [x] 1.1 Proposal, design and the frankendesk-token-set delta.

## 2. The set
- [x] 2.1 `css/token-overrides/frankendesk.css`: entry rows, captions, subtle grey token.
- [x] 2.2 `tests/vitest/frankendeskWorkplace.spec.js`: the rules.

## 3. Verification
- [x] 3.1 vitest, stylelint.
- [x] 3.2 compdiff run 46641428443: colours and inset match; height and size needed !important (follow-up).
- [x] 3.3 compdiff run 46644641176: rows 40px/15px hold.
- [ ] 3.4 compdiff after captions, create button and wrapper corners.
