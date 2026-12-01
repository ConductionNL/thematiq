# Tasks: KVK's colours mapped as kvk.nl draws them

## 1. Spec
- [x] 1.1 Proposal, design and the token-reference delta.

## 2. The set
- [x] 2.1 Investigate upstream 1.0.0, kvk.nl and the origin of the petrol bar (notes on the reference page).
- [x] 2.2 `token-sets.json`: the primary, the layout block, the description and the note.
- [x] 2.3 `css/tokens/kvk.css` through the token sync with `--pin`; the dark variant regenerated.
- [x] 2.4 `css/token-overrides/kvk.css`: the page in the dark.
- [x] 2.4a The login card pinned to upstream `border-radius.md` (8px), as kvk/SignIn draws it; the dark variant, catalogue and goldens regenerated.
- [x] 2.5 `css/header-workplace.css`: the app name reads the set's header colour.
- [x] 2.6 Render check on a throwaway Nextcloud 34: light and dark, compared with kvk/Kop and kvk/Dashboard.

## 3. Reference notes
- [x] 3.1 `TokenReferenceService`: `docs/reference/token-set-notes/<id>.md` after the summary.
- [x] 3.2 `docs/reference/token-set-notes/kvk.md`.

## 4. Tests and generated files
- [x] 4.1 PHPUnit: the notes; KVK resolves the top band; the other sets keep their defaults.
- [x] 4.2 Vitest: the shipped sets that name layout options.
- [x] 4.3 Regenerated reports and goldens.
