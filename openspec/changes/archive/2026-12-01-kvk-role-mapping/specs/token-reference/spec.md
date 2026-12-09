## ADDED Requirements

### Requirement: A Reference Page Carries The Set's Notes
When `docs/reference/token-set-notes/<id>.md` exists for a set, its Markdown reference page MUST
include that file's content, trimmed, after the summary lines and before the first table. A set
without the file MUST get the page it had before. The notes are hand-written and MUST survive a
regeneration of the page.

#### Scenario: A set with notes
@e2e exclude Pure service logic: PHPUnit tests/Unit/Service/TokenReferenceServiceTest.php
- GIVEN a set `voorbeeld` and `docs/reference/token-set-notes/voorbeeld.md`
- WHEN its Markdown reference is rendered
- THEN the notes MUST appear between the contrast line and the first `## ` table heading

#### Scenario: A set without notes
@e2e exclude Pure service logic: PHPUnit tests/Unit/Service/TokenReferenceServiceTest.php
- GIVEN a set without a notes file
- WHEN its Markdown reference is rendered
- THEN the page MUST be the summary followed by the tables, as before
