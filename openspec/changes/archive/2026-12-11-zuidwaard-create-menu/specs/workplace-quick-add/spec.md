## ADDED Requirements

### Requirement: A written entry with the own action's name steps back for it
When `create_items` lists the open app's own create action and that action is on the page, a written
entry (a page or a Files kind) whose label is the own action's text MUST be left out of the create
menu, so the menu never lists the same name twice. On a page without an own create button the written
entry MUST be listed as before.

#### Scenario: Nieuwe lead on a Pipelinq page
@e2e exclude the create menu's contents depend on the installed apps; proven by tests/vitest/headerCreateItems.spec.js (leaves out a written entry with the open app's own name)
- GIVEN the zuidwaard set, whose entries list the own action and then Nieuwe lead (Pipelinq), and a Pipelinq page whose own create button reads "Nieuwe lead"
- WHEN the create menu opens
- THEN it MUST list Nieuwe lead once, as the app's own action, followed by the other entries

#### Scenario: Nieuwe lead on a page without an own button
@e2e exclude proven by tests/vitest/headerCreateItems.spec.js (keeps a written entry on a page whose app has no create button of its own)
- GIVEN the same entries and a page whose app has no create button
- WHEN the create menu opens
- THEN it MUST list Nieuwe lead as the page entry
