## ADDED Requirements

### Requirement: The Set Arranges The Apps Menu
The `baarn` entry MUST carry an `app_menu` block whose first group lists the organisation's own
apps in the AppMenu board's order (launchpad, dossiq, pipelinq, decidiq, learniq, portaliq,
opencatalogi, thematiq), each with a Dutch and an English description, followed by a Nextcloud
group. No text in the block MAY name another municipality.

#### Scenario: The menu opens in the board's order
@e2e exclude Unit: vitest tests/vitest/baarnTokenSet.spec.js (groups the organisation's own apps first, in the board's order, then Nextcloud)
- GIVEN the `baarn` set with the workplace header
- WHEN the apps menu opens
- THEN the installed apps of the first group MUST appear in the board's order with their descriptions

#### Scenario: The texts name Baarn
@e2e exclude Unit: vitest tests/vitest/baarnTokenSet.spec.js (speaks of Baarn, Dutch first, plain language, never of another municipality)
- GIVEN the `baarn` set
- WHEN the block's texts are read
- THEN none MUST name Zuiddrecht and each MUST have a Dutch and an English form
