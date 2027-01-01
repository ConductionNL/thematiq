# Northwind: Conduction 2026 with a white workplace bar

## Why
The Northwind demo company should look like its own boards, not like Conduction: a white top bar on Nextcloud and, through openproject-thematiq, on OpenProject. Conduction 2026 itself keeps its cobalt bar (ConductionNL/thematiq#4343).

## What changes
- token-sets.json: a set `northwind` that extends `conduction-new`, same design system, with the Conduction 2026 logo.
- css/tokens/northwind.css: three overrides, the workplace header background (white), ink (cobalt-900, 17.7:1 on white) and hover wash (cobalt-50). Nothing else.
- css/tokens/dark/northwind.css: the dark layer of conduction-new, unchanged, because a white bar on a dark page glares. Its header hash matches the light file, so the generator leaves it alone.
- tests/vitest/northwindTokenSet.spec.js, and the generated reference, contrast, coverage and compiled files from `bash scripts/token-set-gate.sh`.

## Not in this change
The openproject-thematiq catalogue, the workspace-demo pin and the Northwind demo wiring, and the before and after screenshots; they follow in their own repos.
