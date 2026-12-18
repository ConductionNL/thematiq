## ADDED Requirements

### Requirement: La Frankendesk's apps menu follows board AppMenu
With the `frankendesk` set active, the apps menu MUST show one section headed "Apps" with the installed apps in the board's order, each with the board's name and one-line purpose, the drag hint beside the heading, the external systems under "Systemen van het bureau" always open, and "Appmenu instellen" with the count of apps and systems in the footer.

#### Scenario: The set's block resolves to the board's texts
@e2e exclude Config check: AppMenuService::resolveMenu reads token-sets.json
- GIVEN the `frankendesk` set and the language nl
- WHEN the menu is resolved
- THEN the first group MUST be titled "Apps" and start with launchpad as "Vandaag", `hintPlace` MUST be "title", `externalTitle` "Systemen van het bureau", `externalOpen` true and `settingsLabel` "Appmenu instellen"

#### Scenario: Other sets keep their menu
@e2e exclude Config check: the block is on the frankendesk set only
- GIVEN any set other than `frankendesk`
- WHEN the menu is resolved
- THEN it MUST be the same as before
