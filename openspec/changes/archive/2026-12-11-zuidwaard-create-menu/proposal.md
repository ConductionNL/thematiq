---
kind: code
---

## Why

Board zuidwaard/CreateMenu (design-system #1467, the business setup of the workspace-demo) draws
the top bar's written create button pressed, with the menu an installation company needs under it:
the open app's own action, then a new lead, job, invoice, appointment, email, document and contact.
The zuidwaard set already asks for the written button (`--thematiq-quick-add-labelled`, only in apps
with a create button of their own) but names no `create_items`, so its menu still listed the Files
creators and Nextcloud's actions.

Listing "Nieuwe lead" for every page meets Pipelinq's own create button, which reads the same: the
menu would say it twice. No set could avoid that without leaving the entry out everywhere else.

## What changes

- Generic (js/app-menu.js): a written entry with the same name as the open app's own action steps
  back for it, when the own action is listed on that page. Every other set keeps its menu as before;
  KVK lists nothing its apps' own buttons read.
- Zuidwaard (token-sets.json): eight `create_items`, nl then en, in the board's order: the own
  action, Nieuwe lead (Pipelinq), Nieuwe klus (Planninq), Nieuwe factuur (Shillinq), Nieuwe afspraak
  (Calendar), Nieuwe e-mail (Mail), Nieuw document (a Files kind) and Nieuw contact (Contacts), each
  with the board's outline glyph. An entry whose app is not in the person's navigation stays away, as
  the spec already says.
- Tests: tests/vitest/headerCreateItems.spec.js (the same-name rule, and the entry kept without an
  own button), tests/vitest/zuidwaardTokenSet.spec.js (the entries, their order, labels and targets).

**Out of scope:** the board's claim that a launchpad start page shows the written button with the
role's object (Nieuwe lead for the adviser): launchpad's own create button decides that, not the set.
