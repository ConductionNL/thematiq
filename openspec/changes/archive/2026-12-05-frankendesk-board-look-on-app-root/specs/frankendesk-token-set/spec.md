## ADDED Requirements

### Requirement: La Frankendesk's board-look rules reach the app root's board look
With the `frankendesk` set active, a rule meant for a board-look page MUST match when `.cn-look-board` sits on an
ancestor of `#app-content-vue` (nextcloud-vue's CnAppRoot) as well as when it sits inside it (CnDetailPage). No
selector in the set MAY reach a board look only through `#app-content-vue .cn-look-board`.

#### Scenario: A list page under a board-look app
@e2e exclude Static file check: tests/vitest/frankendeskWorkplace.spec.js reads the sheet
- GIVEN `css/token-overrides/frankendesk.css`
- WHEN every rule's selector is read with `:is(.cn-look-board #app-content-vue, #app-content-vue .cn-look-board)` removed
- THEN no selector MUST still contain `#app-content-vue .cn-look-board`
