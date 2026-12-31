# paragraph-token Specification

## Purpose
The paragraph token is forced outside the board look and a default inside it. Created by change `paragraph-token-yields-in-board-look` (archived 2026-10-30 under `openspec/changes/archive/`). Requirements: The paragraph token is forced outside the board look and a default inside it.

## Requirements

### Requirement: The paragraph token is forced outside the board look and a default inside it

The nldesign theme SHALL force the paragraph token on paragraphs outside the nextcloud-vue board look, and inside it SHALL
apply the token only as a default that any component rule overrides.

#### Scenario: A board-look note
@e2e exclude the rules are read from css/systems/nldesign/theme.css with postcss, not a rendered page; vitest tests/vitest/paragraphTokenBoardLook.spec.js::gives a board-look paragraph the token at no weight and without !important and tests/vitest/paragraphTokenBoardLook.spec.js::forces no paragraph size on every <p>, only outside the board look

- **WHEN** a board-look component draws a 13px note as a `<p>`
- **THEN** it renders at 13px, and a `<p>` without a size of its own renders at the paragraph token
