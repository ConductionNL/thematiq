# Tasks
- [x] 1.1 Proposal, design, spec delta (PR a).
- [x] 2.1 `AppMenuPolicy`: read, check, store `menu.personalPolicy`; PHPUnit for every key x policy incl. refusals.
- [x] 2.2 `AppMenuSettings::effective` and `saveOverrides` apply the policy; reset defaults clears it.
- [x] 2.3 Pins and order endpoints follow the policy (403 on fixed, additive strips).
- [x] 2.4 Settings API: `policy` and `adminValues` in show; `personalPolicy` in saveDefaults; audit (PR b).
- [x] 3.1 Admin choice per key; person scope read-only and locked entries; Dutch and English strings; vitest (PR c).
- [x] 4.1 Configuration bundle `appMenu.personalPolicy` (PR d); no token set default (governance, not theming: see design).
- [x] 4.2 kvk-demo seed line through lane KH: `{"pinned":"additive","hidden":"additive"}`. kvk-demo seed carries the line (demos/kvk/snapshot/seed.sh menu.personalPolicy {"pinned":"additive","hidden":"additive"}).
