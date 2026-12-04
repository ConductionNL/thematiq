## ADDED Requirements

### Requirement: The Unread Mark On The Bell Is Red In Every House Style
While the signed-in person has an unread notification, the mark on the header's bell (the dot, or
the count where a set shows one) MUST be filled with `--thematiq-bell-unread`, which MUST default to
the set's error red (`--nldesign-color-error`), and a count's figures MUST use
`--thematiq-bell-unread-text`, defaulting to the error button's label colour. A set MAY name another
red for the token; no set MUST paint the mark in its accent or badge colour.

#### Scenario: A set without a count
- GIVEN the vaartveld set and a person with an unread notification
- WHEN any page is drawn
- THEN Nextcloud's dot on the bell MUST be filled with #B30000

#### Scenario: A set with a count
- GIVEN the kvk set and a person with two unread notifications
- WHEN any page is drawn
- THEN the badge MUST show "2" in white on #d70d0d

## MODIFIED Requirements

### Requirement: A Set May Show The Number Of Unread Notifications On The Bell

#### Scenario: KVK with three unread notifications
- GIVEN the kvk set and a person with three unread notifications
- WHEN any page is drawn
- THEN the bell's button MUST carry `data-thematiq-bell-count="3"`
- AND the badge MUST show "3" in 11px bold white figures on the unread red, at least 18px wide
