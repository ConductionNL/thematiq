## ADDED Requirements

### Requirement: The Search Field Never Lies Under A Written Create Button
With a written create button in the workplace bar, the search field MUST stay in the flow of the
bar's end, so the button and the field never overlap.

#### Scenario: The KVK bar at 1440px
- GIVEN the kvk set (a written create button) and no pinned apps
- WHEN an app page is drawn at 1440px
- THEN the search field's box MUST NOT intersect the create button's box

#### Scenario: A set with the round plus
- GIVEN the zuiddrecht set
- WHEN an app page is drawn at 1440px
- THEN the search field MUST stay centred in the bar as before
