# Delta: frankendesk-token-set

## ADDED Requirements

### Requirement: The top bar ends as board Header draws it
With the frankendesk set active at 513px or wider, the top bar MUST end 20px after the user chip, with no end margin
on `.header-end`, the divider before the person 10px after the control before it and 6px before the person, and
the chip's chevron in the subtle grey.

#### Scenario: The search field reaches its board width
- GIVEN the frankendesk set at 1440px, five named pins, the bell and the user chip of board Header
- WHEN the top bar is drawn
- THEN the user chip ends 20px from the window's right edge
- AND the search field is 394px wide, within compdiff's size tolerance

#### Scenario: Other sets keep their bar
- GIVEN the zuiddrecht or kvk set
- WHEN the top bar is drawn
- THEN none of these rules apply, because they live only in css/token-overrides/frankendesk.css
