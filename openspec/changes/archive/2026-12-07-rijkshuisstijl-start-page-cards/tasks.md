# Tasks

- [x] 1. Proposal, design, delta.
- [x] 2. rijkshuisstijl.css section 9.
- [x] 3. Vitest rule check.
- [x] 4. Measure rijkshuisstijl-LpToday and -LpTeamLead on the ministry demo.
  - Measured 7 Dec 2026 by localhost-1 on the laptop demo host (NC 34.0.0 + PG 16, OR main db863cba, thematiq development with #3095-#3097, dossiq 84faed27, launchpad dd4cf484, workspace-demo ministry seed 1559dd6; the rijkshuisstijl licence confirmed by admin through Thematiq admin on the local stack only, per coordinator DECISION 2026-12-07T08:18:11Z; compdiff, design-system main c057b15, boards fresh). rijkshuisstijl-LpToday 30/38 paired: widget cards square (radius 0), no shadow, padded 20/22, titles 24px bold lintblauw, greeting 40px lintblauw on the white band (band 300 vs 297, title y 140 vs 149), ground cool-grey 50; 13 flagged, mostly list insets and link-card widths that follow the seed's rows, one figure colour rgb(1,104,155) vs rgb(0,123,199). rijkshuisstijl-LpTeamLead 26/29 paired: same card rules as LpToday; 14 flagged: the band 300 vs 320 and greeting x 104 vs 112, the team table's first column bold (title column) where the board draws it regular, card separators and list insets.
- [x] Section 9b: the content flush to the window (body container margin and radius 0) and section headings 24px lintblauw (run 47302080112).
- [x] Section 9c: a table row's next action as a bold lintblauw link (white on white before; run 47302080112).
