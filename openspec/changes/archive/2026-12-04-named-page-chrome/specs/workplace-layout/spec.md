## ADDED Requirements

### Requirement: A Page Address May Word The Search Field
A key of `search_placeholders` that starts with `/` MUST name the start of a page address. On a page whose address
(without the web root and `/index.php`) starts with such a key, the search field MUST show that key's words, the
longest matching key first, over the app's words. Without a matching key the app's words MUST stay.

#### Scenario: KVK dashboard
- GIVEN `search_placeholders` `{"launchpad": "Zoek op het intranet", "/apps/launchpad/dashboards/": "Zoek in alle apps"}`
- WHEN /index.php/apps/launchpad/dashboards/<id> is drawn, or LaunchPad moves there without a reload
- THEN the search field MUST read "Zoek in alle apps"
- AND on /apps/launchpad/start it MUST read "Zoek op het intranet"

#### Scenario: A map without address keys
- GIVEN a map with app ids and `*` only
- WHEN any page is drawn
- THEN the words MUST be the same as before this change

### Requirement: A Named Page May Mark No Pinned App Current
For a set that puts `--thematiq-pin-current-on-named-page: none` on the pin row, the open app's pin MUST NOT carry
`aria-current` (nor its look) while the root element carries a non-empty `data-page-name`. Every other set MUST mark
the open app's pin current as before.

#### Scenario: KVK dashboard
- GIVEN the kvk set, Intranet (launchpad) pinned, and LaunchPad showing a dashboard with `data-page-name="Dashboard"`
- WHEN the bar is drawn or the attribute appears without a reload
- THEN no pin MUST be current
- AND when the attribute is removed the Intranet pin MUST be current again

#### Scenario: Another set
- GIVEN the zuiddrecht set and a dashboard with `data-page-name`
- WHEN the bar is drawn
- THEN the open app's pin MUST stay current
