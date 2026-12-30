# Tasks: navigation-collapse

One story (one PR from fresh `main`).

## 1. The button and the column
- [x] `js/navigation-collapse.js`: root attribute before draw, `place()` with a throttled `MutationObserver`, toggle with labels and `aria-expanded`, `localStorage` with try/catch, `resize` after a toggle, `storage` follow, tooltips on pointerover, capture-phase click that opens first for collapsible-only entries and the settings header
- [x] Un-ignore the new script in `.gitignore` (the `js/` allow list)
- [x] `css/navigation-collapse.css`: hidden below 1024 px; the button; the collapsed column with nc-vue and NcAppNavigation classes only, Nextcloud and nldesign variables with fallbacks
- [x] The person's collapse wins over the shared rail of `css/workplace-layout.css` (no unfold on hover or focus while collapsed)
- [x] App specifics under `:root[data-thematiq-navigation='collapsed']` in `css/workplace-apps/mail.css`, `spreed.css`, `calendar.css`, `contacts.css` (check each app at 1440 px)
- [x] `HeaderUserService::NAVIGATION_COLLAPSE_SCRIPT` in `HEADER_SCRIPTS` (after `header-bell`); `LayoutStylesheets::NAVIGATION_COLLAPSE_STYLESHEET` whenever header sheets load; `js/admin.js` `setConditionalLayer('navigation-collapse', workplaceHeader)`
- [x] `css-architecture` spec scenario of `topBarScripts` gains `navigation-collapse` after `header-bell` (update the main spec at archive)
- [x] l10n: "Collapse menu" / "Menu inklappen", "Expand menu" / "Menu uitklappen" in every language file (English for the others until translated)
- [x] Budget: add the sheet to `sheetsFor()` in `tests/vitest/layoutBudget.spec.js` and raise the caps by exactly its measured weight, and REQ-TQSS-007 with it (or what Ruben decides on the open question)
- [x] Regenerate the golden fixtures the CSS hash tests use
- [x] Vitest `tests/vitest/navigationCollapse.spec.js`: every scenario
- [ ] Manual check in Files, Mail, Calendar, Talk, Deck, Contacts and one fleet app (dossiq) at 1440 px, light and dark, with zuiddrecht and conduction-new; screenshots in the PR
