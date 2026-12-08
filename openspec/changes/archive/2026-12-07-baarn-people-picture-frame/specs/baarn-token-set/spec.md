## ADDED Requirements

### Requirement: The baarn set frames a launchpad people picture
The baarn set MUST give a launchpad people list drawn with `listAvatar: 'picture'` a 2px frame in the main background,
a 1px ring in the hairline colour, square corners and 14px initials.

#### Scenario: The Today page's new colleagues
- GIVEN the baarn set and the New colleagues placement with `listAvatar: 'picture'` and a 44px badge
- WHEN the card renders
- THEN each row starts with a square 48px tile with a white frame and a hairline ring
- AND a placement with plain `listAvatar: 'initials'` keeps its badge
