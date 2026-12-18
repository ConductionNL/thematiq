# Tasks: a focused text field draws one ring

## 1. Spec
- [x] 1.1 Proposal, design and the nl-design delta.

## 2. The rule
- [x] 2.1 `css/systems/nldesign/theme.css`: the field ring rule and its relative-colour branch.
- [x] 2.2 Render check in a harness (NcInputField 8.42 and 9.9, NL Design sheets, KVK): before two rings, after one.

## 3. Tests
- [x] 3.1 `tests/vitest/textFieldFocusRing.spec.js`.
- [x] 3.2 Live check on the KvK demo stack: login, a settings field, a dialog field (Ruben). Done by done-thematiq (cloud, 3 Dec 2026 ~23:45Z, under FINISH-ORDER's RUBEN ASLEEP note) on a sandbox NC 34 + PostgreSQL 16 with thematiq development eac098c and the kvk-demo seed's thematiq lines (set kvk, --sync-core): login user field, personal settings Full name field and the Files 'Nieuwe map' dialog field each draw one ring: outline solid 2px in the focus colour (srgb 0 0.32 0.43), offset -1px, radius 4px, box-shadow none on the field and its wrapper; the label notch meets the ring with straight ends. Ruben can still look on :8076.
