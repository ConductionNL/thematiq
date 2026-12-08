## ADDED Requirements

### Requirement: The Login Panel's Feature Block May Have Its Own Corner
The login aside's feature block MUST read `--thematiq-login-feature-radius` first, then
`--thematiq-login-aside-radius`, then `--border-radius-container`.

#### Scenario: KVK's panel
- GIVEN the kvk set (panel radius 0, feature radius 8px)
- WHEN the login page is drawn at 1440px
- THEN the figure cards MUST be square and the Werkplek block MUST have an 8px corner
