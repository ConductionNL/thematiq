# Tasks

- [x] 1. Proposal, design, delta.
- [x] 2. `css/token-overrides/frankendesk.css` navigation section.
- [x] 3. vitest, stylelint.
- [x] 4. Measure `frankendesk-Sidebar` on the frankendesk demo. Measured by live-1 (6 Dec 2026, sandbox NC 34.0.6 + PostgreSQL 16, OpenRegister main, thematiq/dossiq/launchpad development, dossiq packages + example set frankendesk, launchpad frankendesk-boards, `thematiq:theme:set frankendesk --sync-core`; compdiff --chrome nav --live-region '#app-navigation-vue' on /apps/dossiq/cases?savedView=default:my-caseload as anneli): 16 of 18 parts paired, every styling property equal: Mijn zaken current (ground #F5F5FE, 700, #000091, 2px rail), words 44px in, captions 700, the count 22px on #E5E5E5 in 500 with radius 11, Instellingen 0 flags. Left are data only: the counts (23 vs 9, Mijn zaken none for this user) and the two pinned views of the demo user (Onboardings deze maand, Wacht op de organisatie), which the example set does not seed.
- [x] 5. Counts of the board look (`.cn-app-nav__count`) on the chip grey in 500; the settings foldout as an entry (measure 20261204-1157: Sidebar 3 high left, two of them these).
- [x] 6. Re-measure `frankendesk-Sidebar` (20261204-1252: counts match; the foldout container still spans the panel, inset 0, words 58 in).
- [x] 7. The foldout's 14px as a margin on the container, not a padding.
- [x] 8. Re-measure `frankendesk-Sidebar`. Same run as 4: the foldout and the counts 0 style flags.
