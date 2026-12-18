# Tasks
- [x] Muted and subtle text #69697d (light)
- [x] Navigation counters as 22px pills
- [x] Data grid head 12px/500, no fill, row hover grey
- [x] Focus ring on links, buttons and fields
- [x] Dark surfaces of board SignInDark
- [x] Vitest assertions, contrast comment updated
- [x] Re-measure Header, Sidebar, SignIn, LpToday, DqCases (coordinator, compdiff --ds frankendesk) Re-measured by done-thematiq (cloud, 4 Dec 2026 ~01:00Z) on a sandbox La Frankendesk stack: NC 34 + PostgreSQL 16, thematiq development 0790076, launchpad/dossiq/pipelinq development, OpenRegister main, the frankendesk demo seed's thematiq/launchpad/dossiq/pipelinq lines and the frankendesk example set; workspace-demo .github/compdiff/frankendesk.tsv. High/medium vs frankendesk.baseline.json: AppMenu 33/0 (35/0), DqCase 13/7 (13/7), DqCases 9/14 (7/13), Header 13/0 (12/0), LpTeamLead 14/2 (14/1), LpToday 10/5 (12/4), Sidebar 20/0 (16/0), SignIn 2/3 (2/2), PqOrganisation not measured (step error). The boards this change was built and measured for were replaced on 2 Dec by La Frankendesk v2, the tricolore set (design-system #1307 #1310 #1311 #1312), after this change; the tricolore changes are archived (#2716). What still differs from the v2 boards (Header pins 40 px and regular weight, app name 700 at 79 px, logo 36 px high; navigation text 44 px in, captions 700, counter pill) is queued as a follow-up in COORDINATOR-QUEUE (done-thematiq DECISION 4 Dec), not this change's scope. La Frankendesk is no longer one of the workspace-demo setups (setups.tsv).
