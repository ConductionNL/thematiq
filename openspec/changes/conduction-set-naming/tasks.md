# Tasks: conduction-set-naming

Three stories, each one PR from fresh `main`. 2 waits for 1 (both edit the conduction-new `app_menu` block).

## 1. Launchpad, Cases and Projects
- [ ] `js/header-brand.js`: `setTitle(appId)` from `appTitles` of the `thematiq` / `app-menu` state, in the order of design.md
- [ ] `token-sets.json` conduction-new `app_menu.app_titles`: drop `launchpad`, add `dossiq` and `integration_openproject`; `composer compile:manifest`
- [ ] `workplace-layout` main spec scenario "Pin title per set" no longer names the conduction set (archive step)
- [ ] Vitest: headerBrand "shows the name the set gives the app", appMenuAppTitles for the conduction-new names
- [ ] Check every place that asserted "Vandaag" for conduction-new (vitest, e2e, the workspace demo seed) and update it

## 2. Nine blocks on the grid button, hexagons on Launchpad
- [ ] Remove the hexagon `--tq-icon` from the grid icon rule in `css/token-overrides/conduction-new.css` (keep 22 px), update its header comment
- [ ] `token-sets.json` conduction-new `app_menu.app_icons.launchpad.path` (design.md); `composer compile:manifest`
- [ ] `js/app-menu.js`: a configured icon also sets `--app-icon-url` on `.app-icon__img`
- [ ] Vitest: appMenuAppIcons mask tile; conductionNewRailAndMotion nine blocks and Launchpad hexagons
- [ ] Regenerate CSS golden fixtures

## 3. Navigation labels as in OpenProject
- [ ] Shared rule under `@container style(--thematiq-nav-label-uniform: 1)` in `css/systems/nldesign/element-overrides.css`
- [ ] conduction-new tokens: weights 400, `--thematiq-nav-label-uniform: 1`, navigation colour cobalt-900; update the override's comment
- [ ] Regenerate `css/tokens/dark/conduction-new.css`, the conduction-new reference doc, the shell catalogue, the golden fixtures
- [ ] Vitest: the token values and the shared rule
- [ ] Manual check in Files, Mail, Talk and Tasks under conduction-new, light and dark (contrast of cobalt-900 rows on the dark navigation)
