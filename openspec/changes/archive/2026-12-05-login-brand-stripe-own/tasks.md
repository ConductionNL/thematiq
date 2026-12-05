# Tasks: the login card may wear a stripe of its own

- [x] 1. Proposal, design, the brand-stripe delta.
- [x] 2. `css/brand-stripe.css`: `--thematiq-stripe-image`; the login rule reads the two login tokens first.
- [x] 3. `css/tokens/baarn.css`: the NcLogin board's 6:3:1 gold, blue, gold at 5px.
- [x] 4. vitest `workplaceLayout.spec.js` (rule shape, login tokens, baarn values), `layoutBudget.spec.js` under the cap.
- [x] 5. Measure: zuiddrecht with `STYLE=baarn` against NcLogin (coordinator).
  - MEASURED 5 Dec (live-launchpad-1): NC 34.0.6 + PG16, php -S, thematiq development 1983da6 + this PR, launchpad/dossiq/fleet apps development, OR main; `launchpad:demo:load --seed zuiddrecht-boards`, baarn applied as workspace-demo's apply_style (logo, logoheader, name); compdiff (design-system main, workspace-demo zuiddrecht-baarn.tsv rows). The login card's stripe is gold 0-60%, blue 60-90%, gold 90-100% at 5px (linear-gradient on .login-box__wrapper::before), the board's 6:3:1 gold, blue, gold; screenshots side by side agree. NcLogin 2/4: the rest is the card (see baarn-workplace-bar 3.3) and the sandbox's missing municipal sign-in button.
