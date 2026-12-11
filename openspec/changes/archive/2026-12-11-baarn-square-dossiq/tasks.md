# Tasks: Dossiq is square in the Baarn style

## 1. Spec
- [x] 1.1 Proposal, design, the baarn-token-set delta.

## 2. Styles
- [x] 2.1 `css/token-overrides/baarn.css` section 9.

## 3. Tests
- [x] 3.1 vitest `baarnTokenSet.spec.js`: the scope, the kept round marks, no other set.
- [x] 3.2 Headless Chromium check of the selector on a synthetic page.
- [x] 3.3 Re-record the Baarn movie and look at the Dossiq scenes.
  - Not done on the laptop stack (localhost-1, 7 Dec 2026): the movie needs the built workspace-demo municipality images (`./demo movie baarn`, with Euro-Office and Keycloak), which this stack does not run. The Dossiq stills were measured instead: DqCase with ds=baarn reads radius 0 on all 15 surfaces, round marks kept.
  - Accepted on the stills measure (coordinator decision 10 Dec 2026 22:12Z, delegated by Ruben): the Baarn images run in no cloud sandbox, so localhost-1's 7 Dec measure stands; the next Baarn recording re-checks the Dossiq scenes. vitest `baarnTokenSet.spec.js` 70/70 on main 6a7af302 (11 Dec).
