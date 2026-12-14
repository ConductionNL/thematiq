## ADDED Requirements

### Requirement: The Create Menu Names The Company's Objects
The set's `app_menu` block MUST carry `create_items` in the order of board zuidwaard/CreateMenu: the
open app's own action first, then Nieuwe lead (`/apps/pipelinq/`), Nieuwe klus (`/apps/planninq/`),
Nieuwe factuur (`/apps/shillinq/`), Nieuwe afspraak (`/apps/calendar/`), Nieuwe e-mail (`/apps/mail/`),
Nieuw document (the `document` kind) and Nieuw contact (`/apps/contacts/`). Every page entry MUST name
its app, so it stays away where that app is not in the person's navigation. Every label MUST carry
`nl` then `en`, and every glyph MUST be an outline (a `path` with a `stroke`).

#### Scenario: The entries of the set
@e2e exclude Static file check: tests/vitest/zuidwaardTokenSet.spec.js reads the entry
- GIVEN the zuidwaard entry in token-sets.json
- WHEN its `app_menu.create_items` are read
- THEN they MUST be eight, the first the own action and the rest the seven labels above in that order, each page entry with its `app` and `href`, each label `nl` then `en`, each with a stroked path
