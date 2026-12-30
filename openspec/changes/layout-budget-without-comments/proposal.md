## Why

The layout budget (REQ-TQSS-007) measured the stylesheets with their comments. Keeping a page under it meant shortening the comments that explain the CSS (#4005), and the comments hid about 9,500 bytes of real growth on the Deck, Files and Calendar sheets. Ruben decided on 28 Dec 2026 to measure without comments and to set the cap to today's comment-free weight, so growth is measured from now on.

## What changes

- `tests/vitest/layoutBudget.spec.js` strips CSS comments before it measures. The served files stay as they are, because thematiq serves its sheets from `css/` without a build step.
- The caps become today's comment-free numbers: 76,165 bytes raw and 13,777 bytes gzipped at level 9.
- REQ-TQSS-007 names the comment-free measure and the new caps. No user-facing behaviour changes.
- A follow-up story cuts about 9,500 bytes from the Deck, Files and Calendar sheets.
