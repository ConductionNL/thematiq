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
- [x] 4.3 compdiff LpToday and DqCases on the La Frankendesk demo (THEMATIQ_REF to the merged commit). Re-measured by done-thematiq (cloud, 4 Dec 2026 ~01:00Z) on a sandbox La Frankendesk stack: NC 34 + PostgreSQL 16, thematiq development 0790076, launchpad/dossiq/pipelinq development, OpenRegister main, the frankendesk demo seed's thematiq/launchpad/dossiq/pipelinq lines and the frankendesk example set; workspace-demo .github/compdiff/frankendesk.tsv. High/medium vs frankendesk.baseline.json: AppMenu 33/0 (35/0), DqCase 13/7 (13/7), DqCases 9/14 (7/13), Header 13/0 (12/0), LpTeamLead 14/2 (14/1), LpToday 10/5 (12/4), Sidebar 20/0 (16/0), SignIn 2/3 (2/2), PqOrganisation not measured (step error). The boards this change was built and measured for were replaced on 2 Dec by La Frankendesk v2, the tricolore set (design-system #1307 #1310 #1311 #1312), after this change; the tricolore changes are archived (#2716). What still differs from the v2 boards (Header pins 40 px and regular weight, app name 700 at 79 px, logo 36 px high; navigation text 44 px in, captions 700, counter pill) is queued as a follow-up in COORDINATOR-QUEUE (done-thematiq DECISION 4 Dec), not this change's scope. La Frankendesk is no longer one of the workspace-demo setups (setups.tsv).
