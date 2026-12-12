---
kind: code
---

## Why

Board zuidwaard/Header (design-system #1468, the business setup of the workspace-demo) measured
the workplace bar at 1440: with six titled pins, a written create button and the name and role
beside the avatar, a long role (Kantoor en personeelszaken next to Nieuwe medewerker) pushed the
bar 86 px past the edge on the board and, in the app, pushes the search field to its 160 px floor
and then folds a pin. The bar's order of giving way is the field, then the pins; the person's
words had no ceiling at all, so one long profile role cost the company an app in the bar.

## What changes

- Generic (css/header-workplace.css): the label's words sit in a column of 150 px at most; the
  name and the role each end in an ellipsis. Below 1024 px the words still drop as before.
- Generic (js/header-user.js): the account menu's button carries the full name and role as its
  title, so a hover shows what the label cut. The button keeps its own accessible name.
- Spec: workplace-layout, the name-and-role requirement, one scenario added.
- Tests: tests/vitest/headerWorkplace.spec.js (the rules), tests/vitest/headerUser.spec.js (the
  title, with and without a role).

**Out of scope:** the zuidwaard cast's profile roles themselves (one or two words on the boards:
Adviseur, Planner, Servicemonteur, Administratie, Personeelszaken) are seed data of the business
setup, queued for lane demo-business.
