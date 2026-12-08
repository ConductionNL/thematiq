## ADDED Requirements

### Requirement: A Set May Show The Number Of Unread Notifications On The Bell
With the workplace header, a token set that sets `--thematiq-bell-count: 1` MUST show the number of the
signed-in person's unread notifications on the bell; every other set MUST keep the plain dot and the
page MUST NOT ask the notifications API for it.

#### Scenario: KVK with three unread notifications
- GIVEN the kvk set and a person with three unread notifications
- WHEN any page is drawn
- THEN the bell's button MUST carry `data-thematiq-bell-count="3"`
- AND the badge MUST show "3" in 11px bold dark figures on the set's orange, at least 18px wide

#### Scenario: More than 99
- GIVEN 120 unread notifications
- THEN the badge MUST show "99+"

#### Scenario: Another set
- GIVEN the zuiddrecht set
- WHEN any page is drawn
- THEN no request for the number MUST be made and the bell MUST keep its dot

#### Scenario: The dot goes
- GIVEN the badge shows a number
- WHEN the notifications app drops its dot (everything read)
- THEN the number MUST be removed
