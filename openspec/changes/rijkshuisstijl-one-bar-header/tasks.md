# Tasks

- [x] 1. Proposal, design, delta.
- [x] 2. `token-sets.json`: `header_style: workplace`.
- [x] 3. `css/token-overrides/rijkshuisstijl.css`: section 7, the top bar.
- [x] 4. Tests: rijkshuisstijlTokenSet.spec.js (the bar), layout lists in layoutOptions, workplaceLayout,
  headerBell and LayoutOptionsServiceTest.
- [ ] 5. Measure `rijkshuisstijl-Header` on the ministry demo (coordinator). Sandbox pre-measure (done-thematiq 4 Dec ~08:55Z, NC 34.0.6 + PG16, dossiq development, rijkshuisstijl --sync-core, compdiff --chrome header on /apps/dossiq/): three app reds fixed in the same PR as this note: no map beside the organisation (the set shipped no `img/logos/rijkshuisstijl-emblem.svg`, so the brand block had no emblem; now logo 40 by 48 at 24px, 0 flags), the 2px lintblauw 300 rule lost to the shared `!important` 1px hairline (now #738eab as the board), the search text 15px at 43px with an 18px icon (now 17px at 40px, 20px icon, 0 flags). Left on the sandbox, demo data: organisation name, pinned apps (Intranet, Dossiq, Pipelinq, Agenda, Mail), the person's role, the field's width (560 without pins, 248 beside the board's pins), the board bar's rule counted as border 'extra on live' (the board draws it as an element).
  - blocked: the restricted rijkshuisstijl token set must be licence-confirmed by an administrator in Thematiq admin settings before a sandbox can apply it; a lane does not confirm a licence (BLOCKED-EXTERNAL.md, live-8 7 Dec 2026).
- [x] 6. Section 7e: the row of pins 72px (it was the workplace header's 40px clipped box, so the pins sat 16px low and Mail wrapped away; run 47302080112).
