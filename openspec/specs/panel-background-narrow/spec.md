# panel-background-narrow Specification

## Purpose
The panel catch-all skips nextcloud-vue. Created by change `panel-background-narrow` (archived 2026-10-30 under `openspec/changes/archive/`). Requirements: The panel catch-all skips nextcloud-vue.

## Requirements

### Requirement: The panel catch-all skips nextcloud-vue

The nldesign solid-ground rule SHALL NOT paint an element with a `cn-` class through its `[class*='panel']`
catch-all.

#### Scenario: dossiq's queue
@e2e exclude a stylesheet rule, no page of its own; covered by tests/vitest/panelBackgroundSkipsLibrary.spec.js::skips nextcloud-vue elements (vitest), which asserts the solid-ground panel catch-all leaves nextcloud-vue elements out

- **GIVEN** an index page with a side panel in a nextcloud-vue app under an nldesign set
- **THEN** the page shows the workspace ground around its cards, not the card colour
