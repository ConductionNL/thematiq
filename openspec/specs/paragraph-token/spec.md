# paragraph-token Specification

## Purpose
The paragraph token is forced outside the board look and a default inside it. Created by change `paragraph-token-yields-in-board-look` (archived 2026-10-30 under `openspec/changes/archive/`). Requirements: The paragraph token is forced outside the board look and a default inside it.

## Requirements

### Requirement: The paragraph token is forced outside the board look and a default inside it

The nldesign theme SHALL force the paragraph token on paragraphs outside the nextcloud-vue board look, and inside it SHALL
apply the token only as a default that any component rule overrides.

#### Scenario: A board-look note
@e2e exclude covered in part by tests/vitest/paragraphToken.spec.js::is forced on a paragraph outside the board look and ::is a default inside the board look: no specificity and no !important, so a component size wins (vitest: theme.css forces the paragraph size outside the board look and offers it as a zero-specificity default inside); a 13px note drawn in a browser has no test

- **WHEN** a board-look component draws a 13px note as a `<p>`
- **THEN** it renders at 13px, and a `<p>` without a size of its own renders at the paragraph token
