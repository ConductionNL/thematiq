# panel-background-narrow Specification

## Purpose
The panel catch-all skips nextcloud-vue. Created by change `panel-background-narrow` (archived 2026-10-30 under `openspec/changes/archive/`). Requirements: The panel catch-all skips nextcloud-vue.

## Requirements

### Requirement: The panel catch-all skips nextcloud-vue

The nldesign solid-ground rule SHALL NOT paint an element with a `cn-` class through its `[class*='panel']`
catch-all.

#### Scenario: dossiq's queue
@e2e exclude covered in part by tests/vitest/panelCatchAllSkipsCn.spec.js::lets the [class*='panel'] catch-all reach only elements without a cn- class (vitest: the solid-ground rule's panel catch-all carries :not([class*='cn-'])); the queue page drawn in a browser has no test

- **GIVEN** an index page with a side panel in a nextcloud-vue app under an nldesign set
- **THEN** the page shows the workspace ground around its cards, not the card colour
