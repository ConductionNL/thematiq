# Tasks
- [x] 1.1 Proposal, design, spec delta (PR a).
- [ ] 2.1 `AppMenuPolicy`: read, check, store `menu.personalPolicy`; PHPUnit for every key x policy incl. refusals.
- [ ] 2.2 `AppMenuSettings::effective` and `saveOverrides` apply the policy; reset defaults clears it.
- [ ] 2.3 Pins and order endpoints follow the policy (403 on fixed, additive strips).
- [ ] 2.4 Settings API: `policy` and `adminValues` in show; `personalPolicy` in saveDefaults; audit (PR b).
- [ ] 3.1 Admin choice per key; person scope read-only and locked entries; Dutch and English strings; vitest (PR c).
- [ ] 4.1 Configuration bundle `appMenu.personalPolicy`; token set layout default (PR d).
- [ ] 4.2 kvk-demo seed line through lane KH: `{"pinned":"additive","hidden":"additive"}`.
