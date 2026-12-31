## MODIFIED Requirements

### Requirement: The Brand Block May Take Its Name From The Page Or The Apps Menu
For a set that sets `--thematiq-brand-name: menu`, the workplace brand block MUST show, in this order: the
name the page gives itself in `data-page-name` on the root element; the title the apps menu gives the open
app; the name the set gives the open app in `app_titles`; Nextcloud's navigation name for the open app. Every other
set MUST show the name the set gives the open app in `app_titles`, else Nextcloud's navigation name, so the block says
what the app's pin and tile say.

#### Scenario: KVK start page
@e2e exclude covered by tests/vitest/headerBrand.spec.js::shows the apps menu title when the sheets ask for it (vitest)
- GIVEN the kvk set and an apps menu that titles launchpad "Intranet"
- WHEN /apps/launchpad/start is drawn
- THEN the brand block MUST read "Intranet"

#### Scenario: A page that names itself
@e2e exclude covered by tests/vitest/headerBrand.spec.js::prefers the name the page gives itself and tests/vitest/headerBrand.spec.js::follows the page name when the app moves between its pages (vitest)
- GIVEN the kvk set and an app that sets `data-page-name="Dashboard"` on the root element
- WHEN the page is drawn or the app moves to that page without a reload
- THEN the brand block MUST read "Dashboard"
- AND when the app removes the attribute the block MUST read the name it had before

#### Scenario: Another set
@e2e exclude covered by tests/vitest/headerBrand.spec.js::keeps the navigation name without the property, even when the menu renames the app and tests/vitest/headerBrand.spec.js::ignores the page name without the property (vitest)
- GIVEN the zuiddrecht set, which names no app in `app_titles`, and an apps menu whose groups title an app
- WHEN that app's page is drawn, with or without a page name
- THEN the brand block MUST keep Nextcloud's navigation name

#### Scenario: A set that names an app
@e2e exclude covered by tests/vitest/headerBrand.spec.js::shows the name the set gives the app (vitest)
- GIVEN a set whose `app_titles` name dossiq "Cases"
- WHEN a page of Dossiq is drawn
- THEN the brand block MUST read "Cases"
