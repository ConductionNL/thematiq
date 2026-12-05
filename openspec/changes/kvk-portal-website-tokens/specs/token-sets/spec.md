## ADDED Requirements

### Requirement: The kvk set names the website tokens of its portal boards

The kvk token set SHALL name the website tokens its portal boards draw: a 1212px page column with
24px gutters and a 1164px header column, square corners, a #d9d9d9 card line, #aa418c under the tab
on screen, a 44/52px page title, and the hero band's 48px and 56px room. A workplace page SHALL not
change.

#### Scenario: The portal's content column
- **GIVEN** a portal on the kvk set at 1440px wide
- **WHEN** a visitor opens its start page
- **THEN** the logo, the title and the task tiles start at x 138

#### Scenario: The workplace is untouched
- **GIVEN** an instance on the kvk set
- **WHEN** a member opens a workplace page
- **THEN** no website token is read and the page renders as before
