## ADDED Requirements

### Requirement: Zuiddrecht navigation rows follow the shell canon
In the zuiddrecht token set every row of the app navigation list MUST keep the shell canon's height of 34px with its
label at 14px, the same as every other app and set (same-shell-every-page); the set MUST NOT pin its own row height.
Footer rows keep 40px.

#### Scenario: The case app's navigation in Zuiddrecht
@e2e covered by same-shell-every-page "Files has the boards' navigation"
- GIVEN the zuiddrecht token set is active
- WHEN a user opens an app with a navigation list
- THEN each navigation entry measures 34px high with its label at 14px
