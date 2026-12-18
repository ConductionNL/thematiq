# Tasks: the Zuidwaard create menu

- [x] 1.1 Proposal and the two spec deltas (workplace-quick-add, zuidwaard-token-set).
- [x] 2.1 js/app-menu.js: a written entry with the open app's own name steps back for the own action;
      tests/vitest/headerCreateItems.spec.js.
- [x] 2.2 token-sets.json: `create_items` of the zuidwaard set, nl then en, in the order of board
      zuidwaard/CreateMenu; tests/vitest/zuidwaardTokenSet.spec.js.
- [x] 2.3 css/token-overrides/zuidwaard.css: the top bar comment names the menu and its board.
- [x] 3.1 Live: open the menu on a Pipelinq page and on the planner's start page of the business setup
      and compare with board zuidwaard/CreateMenu; one "Nieuwe lead" on the Pipelinq page.
      Run 11 Dec 2026 on a sandbox NC 34.0.7 (SQLite, php -S; OpenRegister main, launchpad main,
      Pipelinq development, thematiq main 444addfc), set zuidwaard, seed zuidwaard-boards.
      Planner (ilse.dewit, /apps/launchpad/): written button "Nieuwe klus"; menu Nieuwe klus,
      Nieuwe lead, Nieuw document. Pipelinq (joost.hermans, /apps/pipelinq/ and /leads): button
      "Nieuw verzoek" (Pipelinq's own navigation button); menu Nieuw verzoek, Nieuwe lead, Nieuw
      document: one "Nieuwe lead". Planninq, Shillinq, Calendar, Mail and Contacts are not
      installed in the sandbox, so their entries stay away as the spec says. Two reds against the
      board, fixed in the same PR: the funnel and page glyphs drew filled in the bar's near-black
      (the fill-none rule lived in the kvk sheet only; it moves to css/header-workplace.css), and
      the menu had 16px corners, 260px width and 8px entry corners (board: 8px, 272px, 6px;
      tile 6px corners, lines in #243b6b), set in css/token-overrides/zuidwaard.css.
