# workplace-layout Delta

**OpenSpec changes**:

- [menu-app-titles](../../)

## ADDED Requirements

### Requirement: A token set may rename an app without grouping the menu

An `app_menu` block SHALL accept `app_titles`, a map of app id to a name (text, or a map of language code to text).
thematiq SHALL hand the names in the request's language to the apps menu as `appTitles`, the administrator's entry
winning over the set's for the same app, and SHALL leave out an entry with an invalid id or no text. The apps menu SHALL
show that name on the app's pin in the top bar and on its tile, unless a section app's `title` names the app, and SHALL
keep the grid's list of apps.

#### Scenario: Pin title per set

- GIVEN the conduction token set pins launchpad in the header and names it "Vandaag" in `app_titles`
- WHEN the header renders
- THEN the pin reads "Vandaag" instead of "Launchpad"
- AND the apps menu still lists every app

#### Scenario: A section title wins

- GIVEN an `app_menu` whose groups title launchpad "Intranet" and whose `app_titles` name it "Vandaag"
- WHEN the header renders
- THEN the pin and the tile read "Intranet"
