---
kind: code
---

## Why

Ruben (1 Dec 2026, lane FX): La Frankendesk gets the EDIC programme's picture of a baguette, a cheese and a
pretzel, as an SVG, on the grey ground of the light theme. The picture is MijnBureau's (Ministerie van
BZK, EUPL-1.2, MinBZK/mijn-bureau-infra); design-system #1298 vectorised it and the La Frankendesk boards
LpToday and DqCases draw its tone-on-tone variant bottom right behind the cards. Live, nothing draws it
yet: the `page_watermark` layout option (openspec/changes/page-watermark, thematiq #2477) exists and is off
for every set but `kvk`.

## What changes

- **`img/illustrations/`**: the original 600px PNG, the full-colour SVG, the light and dark tone-on-tone
  SVGs and `SOURCE.md` (source, commit, licence, method). `REUSE.toml` names MijnBureau as the holder.
- **`token-sets.json`**: the `frankendesk` entry switches `page_watermark` on and credits the illustration
  in its description.
- **`css/token-overrides/frankendesk.css`**: the `--thematiq-page-watermark-*` tokens: the light variant
  at 40% in the light scheme, the dark variant at 50% in both dark scopes, 440px square, 24px in from the
  window's end and bottom edges, `right bottom`.
- **Docs**: `docs/features/la-suite.md` and `docs/reference/token-set-licences.md` carry the credit.
- The two vitests that pin the set's `layout` block learn the new key.

Generic: nothing changes in shared CSS or PHP. The option and the sheet are the ones every set can use;
only the `frankendesk` entry and its override file change, so every other set draws exactly as before.
