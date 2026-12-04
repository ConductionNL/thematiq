## ADDED Requirements

### Requirement: Zuiddrecht navigation rows are 42px
In the zuiddrecht token set every row of the app navigation list MUST be 42px high, with its label at 15px medium and
the controls' radius, whatever height the component library pins its clickable area to. Footer rows keep 40px.

#### Scenario: The case app's navigation in Zuiddrecht
@e2e exclude CSS-only; measured with compdiff zuiddrecht DqSidebar
- GIVEN the zuiddrecht token set is active
- WHEN a user opens Dossiq
- THEN each navigation entry measures 42px high, 15px, weight 500, radius 8px
