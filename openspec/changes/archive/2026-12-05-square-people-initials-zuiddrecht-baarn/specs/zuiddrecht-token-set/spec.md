## ADDED Requirements

### Requirement: The zuiddrecht set draws a people list's initials and status marks square
The zuiddrecht set MUST draw a people list's initials badge and its status dot with radius 0.

#### Scenario: The department page's colleagues
- GIVEN the zuiddrecht set and a people widget in list layout with initials and a status dot
- WHEN the widget renders
- THEN the initials badge has radius 0
- AND the status dot has radius 0
