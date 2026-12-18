# Tasks: the role layer's logo slots read the set's own logo

## 1. Spec
- [x] 1.1 Proposal, design and the `token-sets` delta.

## 2. Role layer
- [x] 2.1 `css/tokens/vng.css`: header and navbar slots read `var(--nldesign-logo-url, none)`, the footer slot `var(--nldesign-logo-inverse-url, var(--nldesign-logo-url, none))`.

## 3. Filled sets
- [x] 3.1 The 45 converted sets carry the same three lines in their role-layer section, as `partialRoleFill()` now emits them.
- [x] 3.2 Dark variants and token reference pages regenerated (token-set gate).

## 4. Tests
- [x] 4.1 `tests/vitest/roleLayerLogoSlots.spec.js`: resolution per set, no shared inline payload, the fill's output.
