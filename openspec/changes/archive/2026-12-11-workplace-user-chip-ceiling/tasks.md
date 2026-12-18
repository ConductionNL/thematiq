# Tasks: a ceiling on the person's words in the workplace bar

- [x] 1.1 Proposal and the spec delta (workplace-layout).
- [x] 2.1 css/header-workplace.css: the label's words in a 150 px column, each line ending in an
      ellipsis; tests/vitest/headerWorkplace.spec.js.
- [x] 2.2 js/header-user.js: the menu button's title carries the full name and role;
      tests/vitest/headerUser.spec.js.
- [x] 3.1 Live: sign in as a person with a long profile role on the business setup at 1440 and
      compare the bar with board zuidwaard/HqEmployee: six pins, the field at 160 px or more, the
      role cut with an ellipsis, the full role on hover. Run 11 Dec 2026 on a sandbox NC 34.0.7
      (SQLite, php -S; OpenRegister main, launchpad main, Pipelinq development), set zuidwaard with
      --sync-core, Zuidwaard Installatietechniek as the name, ellen.vink with five pins (the apps
      the sandbox has) and titles in the bar. Role "Kantoor en personeelszaken": cut at 150 px with
      an ellipsis (154 px of text), the button's title "Ellen Vink, Kantoor en personeelszaken". The
      bar itself was a red against the board after design-system #1468: pins 12 px in (board 10),
      16 px before the field and 14 px after it (board 12), 6 px between bell, contacts and person
      (board 4), and the brand block's 237 px floor put the apps button at 276 (board 246); the
      field sat at 160 px and a pin folded. Fixed in css/token-overrides/zuidwaard.css: apps button
      at 244, pins from 296 (board 298). After: with the board's role (Personeelszaken) the chip is
      177 px (board 175), all pins in and the field 209 px; with the board's six pins and Nieuwe
      medewerker that leaves about 165 px. With the long role a pin still folds, as #1468 measured
      (286 px of create label and account text against about 200): the seed's short roles carry
      that, queued for lane demo-business in the proposal.
