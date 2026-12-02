## ADDED Requirements

### Requirement: The Brand Block May Take Its Name From The Page Or The Apps Menu
The workplace brand block MUST show, in this order: the name the page gives itself in `data-brand-name` on
the root element; when the set sets `--thematiq-brand-name: menu`, the title the apps menu gives the open
app; else Nextcloud's navigation name for the open app.

#### Scenario: KVK start page
- GIVEN the kvk set and an apps menu that titles launchpad "Intranet"
- WHEN /apps/launchpad/start is drawn
- THEN the brand block MUST read "Intranet"

#### Scenario: A page that names itself
- GIVEN an app that sets `data-brand-name="Dashboard"` on the root element
- WHEN the page is drawn or the app moves to that page without a reload
- THEN the brand block MUST read "Dashboard"
- AND when the app removes the attribute the block MUST read the name it had before

#### Scenario: Another set
- GIVEN the zuiddrecht set and an apps menu that renames an app
- WHEN that app's page is drawn and the page sets no name
- THEN the brand block MUST keep Nextcloud's navigation name
