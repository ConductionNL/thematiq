## ADDED Requirements

### Requirement: The create button stands directly right of the search
While the workplace header draws the create button, the button MUST stand directly to the right of
Nextcloud's search field, in every token set and on every Nextcloud version: on 34, where the search
sits in the end of the bar, and on 35, where it sits in `.header-center`. Nothing MUST stand between
the field and the button. The bar MUST stay one row, with the brand block at its start. A bar
without a search field MUST keep the button before the bell. A set MAY space and place the pair
itself; it MUST NOT separate the two.

#### Scenario: Nextcloud 34
@e2e exclude Unit: vitest tests/vitest/headerCreate.spec.js (stands directly right of the search when the end of the bar holds it)
- GIVEN the workplace header, the create button on, and the search in the end of the bar
- WHEN the bar renders
- THEN the button MUST be the search's next sibling, before the bell

#### Scenario: Nextcloud 35
@e2e exclude Unit: vitest tests/vitest/headerCreate.spec.js (stands directly right of the search in the centre column)
- GIVEN the search in `.header-center`
- WHEN the bar renders
- THEN the button MUST stand in `.header-center`, right after the search

#### Scenario: The search mounts late
@e2e exclude Unit: vitest tests/vitest/headerCreate.spec.js (follows the search again when Nextcloud mounts it after the button)
- GIVEN the button drawn before the bell because no search was in the bar yet
- WHEN Nextcloud mounts the search
- THEN the button MUST move to right after it

#### Scenario: The field leaves the absolute centre
@e2e exclude Unit: vitest tests/vitest/headerWorkplace.spec.js (puts the create button directly right of the search)
- GIVEN a search followed by the create button
- WHEN css/header-workplace.css applies
- THEN the field MUST be in the flow of the bar, 8px before the button, the pair centred between the bar's start and the bell

#### Scenario: The pair is centred on Nextcloud 35 too
@e2e exclude Unit: vitest tests/vitest/headerWorkplace.spec.js (gives the Nextcloud 35 centre column the room between the start and the bell when it holds the pair)
- GIVEN Nextcloud 35, the search and the create button in `.header-center`
- WHEN css/header-workplace.css applies
- THEN `.header-center` MUST take the room between the bar's start and the end column, so the pair stands where it stands on Nextcloud 34
